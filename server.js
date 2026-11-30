require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3005;
const JWT_SECRET = process.env.JWT_SECRET || "safarsathi_dev_secret";
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/* ---------- MongoDB Connection ---------- */
async function connectDB() {
  const localUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/safarsathi";
  try {
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2000 });
    console.log("Connected to Local MongoDB");
  } catch (err) {
    console.log("Local MongoDB not found, starting embedded MongoDB...");
    const mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    console.log("Connected to Embedded In-Memory MongoDB");
  }
}

/* ---------- Mongoose Models ---------- */
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model("User", userSchema);

const messageSchema = new mongoose.Schema({
  senderId: String,
  senderName: String,
  type: { type: String, default: "user" }, // "user" | "tripbot" | "system"
  text: String,
  ts: { type: Date, default: Date.now }
});

const roomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  title: { type: String, default: "Delhi & Weekend Trip Plan" },
  hostId: String,
  members: [{ userId: String, name: String, role: String, online: Boolean }],
  messages: [messageSchema],
  createdAt: { type: Date, default: Date.now }
});
const Room = mongoose.model("Room", roomSchema);

/* ---------- Auth Middleware & Routes ---------- */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Please log out and log back in first." });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: "Session expired — please log out and log in again." });
  }
}
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: "Name, valid email, and 6+ char password required." });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: "Email already registered." });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash });
    const token = jwt.sign({ id: user._id.toString(), name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id.toString(), name: user.name, email: user.email } });
  } catch (e) {
    res.status(500).json({ error: "Registration failed." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase() });
    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const token = jwt.sign({ id: user._id.toString(), name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id.toString(), name: user.name, email: user.email } });
  } catch (e) {
    res.status(500).json({ error: "Login failed." });
  }
});

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

/* ---------- Group Room REST Endpoints ---------- */
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "SS-";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
async function handleCreateRoom(req, res) {
  try {
    let code = generateRoomCode();
    while (await Room.findOne({ code })) code = generateRoomCode();

    const title = (req.body.title || req.body.name || "Group Trip Discussion").trim();
    const room = await Room.create({
      code,
      title,
      hostId: req.user.id,
      members: [{ userId: req.user.id, name: req.user.name, role: "host", online: true }],
      messages: [
        {
          senderId: "tripbot",
          senderName: "TripBot 🤖",
          type: "tripbot",
          text: `Welcome to "${title}"! Share code ${code} with your friends.\n• Tag @TripBot anytime to ask a question, OR chat naturally—I'll suggest places after every 3 messages!`
        }
      ]
    });
    res.json({ room });
  } catch (e) {
    console.error("Create room error:", e);
    res.status(500).json({ error: "Could not create room." });
  }
}

async function handleJoinRoom(req, res) {
  try {
    const code = (req.body.code || "").trim().toUpperCase();
    let room = await Room.findOne({ code });
    if (!room) return res.status(404).json({ error: "Room code not found." });

    const already = room.members.find((m) => m.userId === req.user.id);
    if (!already) {
      room.members.push({ userId: req.user.id, name: req.user.name, role: "member", online: true });
      room.messages.push({
        senderId: "system",
        senderName: "System",
        type: "system",
        text: `${req.user.name} joined the trip room.`
      });
      await room.save();
    }
    res.json({ room });
  } catch (e) {
    console.error("Join room error:", e);
    res.status(500).json({ error: "Could not join room." });
  }
}

app.post("/api/rooms/create", authMiddleware, handleCreateRoom);
app.post("/api/room/create", authMiddleware, handleCreateRoom);
app.post("/api/rooms/join", authMiddleware, handleJoinRoom);
app.post("/api/room/join", authMiddleware, handleJoinRoom);

/* ---------- Smart AI TripBot Engine (Gemini API + Guaranteed Fallback) ---------- */
async function askTripBotAI(room, mode, latestQuestion) {
  const recentChat = room.messages
    .filter((m) => m.type === "user")
    .slice(-8)
    .map((m) => `${m.senderName}: ${m.text}`)
    .join("\n");

  const systemInstruction =
    "You are TripBot, a concise, friendly Indian travel planner inside SafarSaathi group chat. " +
    "Always reply in natural, crisp Hinglish/English matching the users' vibe (max 4-5 short bullet lines, use ₹ for INR estimates). " +
    (mode === "mention"
      ? "A user directly mentioned @TripBot with a specific question. Answer their exact question clearly using the group chat context."
      : "The group has exchanged 3+ messages discussing their trip without tagging you. Proactively suggest 2-3 specific destinations or hangout spots based on what they were just talking about (budget, hills, food, weekend, friends), with estimated ₹/person cost.");

  if (GEMINI_API_KEY) {
    // Try gemini-2.5-flash first, then gemini-2.0-flash if needed
    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    for (const model of models) {
      try {
        const promptText =
          `${systemInstruction}\n\n` +
          `Room Title: ${room.title}\n` +
          `Recent Group Chat:\n${recentChat}\n` +
          (mode === "mention" ? `\nDirect Question for TripBot: ${latestQuestion}` : "\nGive a helpful, proactive place recommendation now:");

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: promptText }] }],
              generationConfig: { temperature: 0.7, maxOutputTokens: 320 }
            })
          }
        );

        const data = await response.json();
        if (response.ok) {
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (reply && reply.trim()) {
            console.log(`[TripBot] Replied via ${model}`);
            return reply.trim();
          }
        } else {
          console.error(`[TripBot] ${model} error:`, data?.error?.message || response.status);
        }
      } catch (err) {
        console.error(`[TripBot] ${model} network error:`, err.message);
      }
    }
  }

  // Guaranteed Context-Aware Fallback (runs immediately if API key is invalid/offline)
  console.log("[TripBot] Using built-in smart fallback reply");
  const low = (recentChat + " " + (latestQuestion || "")).toLowerCase();
  if (/rishikesh/.test(low)) {
    return "🌊 Rishikesh 3-Day Plan (~₹4,800/person):\n• Day 1: Reach Tapovan, Laxman Jhula walk & Triveni Ghat Ganga Aarti\n• Day 2: 16km Shivpuri River Rafting + cliff jumping & Beatles Ashram\n• Day 3: Neer Garh Waterfall & overnight bus back to Delhi!";
  }
  if (/jaipur/.test(low)) {
    return "🏰 Jaipur 2-Day Plan (~₹5,200/person):\n• Day 1: Hawa Mahal, City Palace & Johari Bazaar street food\n• Day 2: Amber Fort morning tour, Jal Mahal & Nahargarh sunset!";
  }
  if (/manali|hill|mountain|snow/.test(low)) {
    return "🏔️ Weekend Hill Picks (~₹5,500–₹8,500/person):\n• Mussoorie & Landour — Bakehouse, Lal Tibba & misty walks (~₹5,500)\n• Manali — Solang Valley, Atal Tunnel & Old Manali cafes (~₹8,500)";
  }
  return "💡 Based on your group chat (₹5,000 weekend budget), here are 2 top picks from Delhi:\n• Rishikesh — Rafting, cafes & riverside camping (~₹4,800/person)\n• Jaipur — Forts, street food & heritage walks (~₹5,000/person)\nTag @TripBot anytime to build a full day-by-day schedule!";
}

/* ---------- Track Unanswered User Messages per Room ---------- */
const roomUserMsgCounter = {};

/* ---------- Socket.IO Real-Time Group Chat ---------- */
io.on("connection", (socket) => {
  socket.on("room:join_socket", async ({ code, user }) => {
    if (!code || !user) return;
    const roomCode = code.toUpperCase();
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    socket.data.user = user;

    // Auto-recreate room in memory if server was restarted
    let room = await Room.findOne({ code: roomCode });
    if (!room) {
      room = await Room.create({
        code: roomCode,
        title: "Group Trip Discussion",
        hostId: user.id,
        members: [{ userId: user.id, name: user.name, role: "host", online: true }],
        messages: []
      });
    } else {
      const m = room.members.find((x) => x.userId === user.id);
      if (m) m.online = true;
      else room.members.push({ userId: user.id, name: user.name, role: "member", online: true });
      await room.save();
    }
    io.to(roomCode).emit("room:presence", room.members);
  });

  socket.on("chat:message", async ({ code, user, text }) => {
    if (!code || !user || !text || !text.trim()) return;
    const roomCode = code.toUpperCase();
    const cleanText = text.trim();

    // Ensure room exists even if server restarted mid-session
    let room = await Room.findOne({ code: roomCode });
    if (!room) {
      room = await Room.create({
        code: roomCode,
        title: "Group Trip Discussion",
        hostId: user.id,
        members: [{ userId: user.id, name: user.name, role: "host", online: true }],
        messages: []
      });
    }

    const userMsg = {
      senderId: user.id,
      senderName: user.name,
      type: "user",
      text: cleanText,
      ts: new Date()
    };
    room.messages.push(userMsg);
    await room.save();

    const savedUserMsg = room.messages[room.messages.length - 1];
    io.to(roomCode).emit("chat:new_message", savedUserMsg);

    const isMentioned = /@?trip\s*bot\b/i.test(cleanText);
    console.log(`[Chat ${roomCode}] ${user.name}: "${cleanText}" | Mentioned: ${isMentioned} | Counter: ${(roomUserMsgCounter[roomCode] || 0) + 1}`);

    if (isMentioned) {
      roomUserMsgCounter[roomCode] = 0;
      const aiReply = await askTripBotAI(room, "mention", cleanText);
      room.messages.push({
        senderId: "tripbot",
        senderName: "TripBot 🤖",
        type: "tripbot",
        text: aiReply,
        ts: new Date()
      });
      await room.save();
      io.to(roomCode).emit("chat:new_message", room.messages[room.messages.length - 1]);
    } else {
      roomUserMsgCounter[roomCode] = (roomUserMsgCounter[roomCode] || 0) + 1;
      if (roomUserMsgCounter[roomCode] >= 3) {
        roomUserMsgCounter[roomCode] = 0;
        const suggestionReply = await askTripBotAI(room, "proactive", cleanText);
        room.messages.push({
          senderId: "tripbot",
          senderName: "TripBot 🤖",
          type: "tripbot",
          text: suggestionReply,
          ts: new Date()
        });
        await room.save();
        io.to(roomCode).emit("chat:new_message", room.messages[room.messages.length - 1]);
      }
    }
  });

  socket.on("disconnect", async () => {
    const { roomCode, user } = socket.data || {};
    if (!roomCode || !user) return;
    const room = await Room.findOne({ code: roomCode });
    if (room) {
      const m = room.members.find((x) => x.userId === user.id);
      if (m) m.online = false;
      await room.save();
      io.to(roomCode).emit("room:presence", room.members);
    }
  });
});
/* ---------- Complete All-India (28 States + 8 UTs) Rich Itinerary Database ---------- */
const INDIA_36_PLACES = {
  "meghalaya|shillong|cherrapunji|sohra|dawki": {
    title: "Meghalaya (Shillong & Sohra)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Nohkalikai_Falls%2C_Cherrapunji%2C_Meghalaya.jpg/960px-Nohkalikai_Falls%2C_Cherrapunji%2C_Meghalaya.jpg",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Umiam_Lake%2C_Shillong%2C_Meghalaya.jpg/960px-Umiam_Lake%2C_Shillong%2C_Meghalaya.jpg"
    ],
    tightNote: "From Delhi to Meghalaya and back under ₹{B} is extremely tight, but doable as a strict backpacking trip using sleeper trains, shared Sumos, basic hostels, and skipping expensive private cabs.",
    d1: ["Explore Police Bazaar on foot & sample local Khasi street food.", "Visit Ward's Lake & Umiam Lake viewpoint via shared local taxi.", "Stay in a budget backpacker hostel in Shillong."],
    d2: ["Take an early shared Sumo/bus to Sohra (Cherrapunji).", "Visit Nohkalikai Falls & Mawsmai Caves via shared local transport.", "Avoid expensive private sightseeing cabs."],
    d3: ["Morning walk around Laitlum / local Shillong viewpoints.", "Head back to Guwahati by afternoon bus to catch your return sleeper train."],
    rows: [
      ["Delhi ↔ Guwahati sleeper train (round trip)", 0.32],
      ["Guwahati ↔ Shillong shared Sumo/bus (round trip)", 0.10],
      ["1–2 nights basic backpacker hostel", 0.14],
      ["Food (3 days local eateries)", 0.15],
      ["Local shared transport & entry tickets", 0.14],
      ["Emergency reserve", 0.15]
    ],
    tips: [
      "Travel in a group of 3–5 so shared cabs and room costs split easily.",
      "Use sleeper trains (Brahmaputra Mail / North East Express), never flights.",
      "Dawki & Nongriat double-decker root bridge are hard to cover comfortably under ₹5,000—focus on Shillong & Sohra."
    ]
  },
  "rishikesh|shivpuri|tapovan": {
    title: "Rishikesh (Uttarakhand)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Trayambakeshwar_Temple_VK.jpg/960px-Trayambakeshwar_Temple_VK.jpg",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/River_rafting_in_Rishikesh.jpg/960px-River_rafting_in_Rishikesh.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Rishikesh is one of the best and most comfortable weekend backpacking trips if you take overnight HRTC/UPSRTC buses and stay in Tapovan hostels.",
    d1: ["Reach Rishikesh early morning, check into a Tapovan hostel.", "Walk across Laxman Jhula & Ram Jhula, chill at Ganga beach.", "Attend the evening Triveni Ghat Ganga Aarti."],
    d2: ["Morning 16km Shivpuri River Rafting + cliff jumping.", "Visit Beatles Ashram & sunset cafe hopping in Tapovan."],
    d3: ["Short morning trek to Neer Garh Waterfall.", "Board evening bus back to Delhi."],
    rows: [
      ["Delhi ↔ Rishikesh overnight bus (round trip)", 0.22],
      ["2 nights Tapovan backpacker hostel", 0.24],
      ["16km River Rafting package", 0.20],
      ["Food & riverside cafes (3 days)", 0.20],
      ["Local autos & entry fees", 0.14]
    ],
    tips: [
      "Book government HRTC/UPSRTC buses from ISBT Kashmere Gate to save ₹600+ over private Volvos.",
      "Stay near Tapovan so most cafes, ghats, and rafting pickup points are walkable."
    ]
  },
  "manali|solang|kullu": {
    title: "Manali & Solang Valley (Himachal Pradesh)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Solang_Valley%2C_Manali.jpg/960px-Solang_Valley%2C_Manali.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Manali is completely doable if you stick to HRTC ordinary/semi-deluxe buses, Old Manali hostels, and local HRTC buses instead of private taxis.",
    d1: ["Arrive in the morning, check into an Old Manali riverside hostel.", "Explore Hadimba Devi Temple, Manu Temple & Old Manali cafes on foot."],
    d2: ["Take an early local HRTC bus/shared cab to Solang Valley.", "Enjoy snow viewpoints, Vashisht hot springs & Mall Road evening walk."],
    d3: ["Morning local Himachali siddu breakfast & Naggar Castle / market walk.", "Catch the evening overnight HRTC bus back to Delhi."],
    rows: [
      ["Delhi ↔ Manali HRTC bus (round trip)", 0.28],
      ["2 nights Old Manali backpacker hostel", 0.24],
      ["Food & local dhabas (3 days)", 0.22],
      ["Local shared transport & sightseeing", 0.16],
      ["Emergency buffer", 0.10]
    ],
    tips: [
      "Travel in a group of 4 to split Solang/Atal Tunnel shared cab costs.",
      "Avoid peak long-weekend Volvo surge prices; book HRTC tickets early."
    ]
  },
  "kasol|tosh|kheerganga|parvati": {
    title: "Kasol & Tosh (Himachal Pradesh)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Parvati_Valley_Kasol.jpg/960px-Parvati_Valley_Kasol.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Parvati Valley (Kasol & Tosh) is a classic backpacker circuit using overnight buses to Bhunter and local HRTC mountain buses.",
    d1: ["Reach Bhunter, catch local HRTC bus to Kasol, check into a hostel.", "Walk the Parvati riverside trail to Chalal village & explore local cafes."],
    d2: ["Take morning shared cab/bus to Barshaini and hike up to Tosh village.", "Enjoy panoramic snow-peak views and bonfire night at a homestay."],
    d3: ["Visit Manikaran Sahib Gurudwara hot springs on the way back.", "Board evening bus from Bhunter to Delhi."],
    rows: [
      ["Delhi ↔ Bhunter bus + local HRTC (round trip)", 0.28],
      ["2 nights hostel / Tosh homestay", 0.22],
      ["Food & Israeli/Himachali cafes (3 days)", 0.24],
      ["Shared Barshaini cabs & local transit", 0.14],
      ["Emergency reserve", 0.12]
    ],
    tips: [
      "Carry warm layers and good grip shoes even in non-winter months.",
      "ATMs in Tosh often run out of cash—withdraw cash in Bhunter or Kasol."
    ]
  },
  "spiti|kaza|kalpa|kinnaur": {
    title: "Spiti Valley (Himachal Pradesh)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Key_Monastery_Spiti_Valley.jpg/960px-Key_Monastery_Spiti_Valley.jpg"
    ],
    tightNote: "Spiti is remote, so under ₹{B} it requires strict government HRTC bus travel via the Shimla–Kinnaur all-weather road and budget homestays.",
    d1: ["Overnight bus to Shimla/Reckong Peo, continue via HRTC to Nako/Tabo.", "Acclimatize and visit ancient Tabo Monastery."],
    d2: ["Reach Kaza by morning HRTC bus, visit Key Monastery & Chicham Bridge.", "Send a postcard from Hikkim (world's highest post office)."],
    d3: ["Morning local Kaza market walk & begin return journey via Reckong Peo."],
    rows: [
      ["Multi-leg HRTC government buses (round trip)", 0.34],
      ["2 nights basic homestay / dorm", 0.22],
      ["Food (3 days local dhabas)", 0.22],
      ["Shared local rides in Kaza", 0.12],
      ["Emergency reserve", 0.10]
    ],
    tips: [
      "Only BSNL/Jio postpaid works reliably in Kaza—inform family in advance.",
      "Keep at least 5–6 total days if travelling all the way from Delhi by bus."
    ]
  },
  "nainital|bhimtal|mussoorie|landour|corbett": {
    title: "Uttarakhand Hills (Nainital / Mussoorie)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Nainital_Lake_view.jpg/960px-Nainital_Lake_view.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Uttarakhand hill stations are super accessible via overnight trains to Kathgodam/Dehradun plus local shared taxis.",
    d1: ["Morning arrival, check into a budget hostel near Mall Road.", "Lake walk / Camel's Back Road & sunset viewpoint."],
    d2: ["Explore nearby lakes (Bhimtal/Sattal) or Landour Bakehouse & Lal Tibba.", "Sample local Kumaoni/Garhwali snacks."],
    d3: ["Morning temple/viewpoint visit & catch afternoon train/bus back to Delhi."],
    rows: [
      ["Delhi ↔ Kathgodam/Dehradun train + shared cab", 0.22],
      ["2 nights budget hostel / guesthouse", 0.26],
      ["Food & bakery cafes (3 days)", 0.24],
      ["Local shared cabs & boating/entry", 0.18],
      ["Emergency reserve", 0.10]
    ],
    tips: [
      "Book Ranikhet Express / Jan Shatabdi early for ₹200–₹450 train fares.",
      "Use shared jeeps from the station instead of private hotel pickups."
    ]
  },
  "jaipur|udaipur|jodhpur|jaisalmer|pushkar|rajasthan": {
    title: "Rajasthan Heritage Circuit",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Amer_Fort%2C_Jaipur%2C_India.jpg/960px-Amer_Fort%2C_Jaipur%2C_India.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Rajasthan is one of India's best value trips with overnight Sleeper trains, student-discounted monument passes, and rooftop hostels.",
    d1: ["Morning arrival, check into a central heritage hostel.", "Visit Hawa Mahal / City Palace & explore old bazaar street food."],
    d2: ["Early morning Amber Fort / Mehrangarh / Lake Pichola sightseeing.", "Catch sunset at Nahargarh Fort / Sajjangarh."],
    d3: ["Morning stepwell/market walk & board return overnight train."],
    rows: [
      ["Delhi ↔ Rajasthan sleeper train (round trip)", 0.18],
      ["2 nights heritage hostel", 0.24],
      ["Food & famous street snacks", 0.24],
      ["City bus / auto / shared e-rickshaw", 0.18],
      ["Monument entry & buffer", 0.16]
    ],
    tips: [
      "Carry your college ID card—monument entry drops by 50%–80%!",
      "Use low-floor city buses and shared e-rickshaws between forts."
    ]
  },
  "varanasi|banaras|kashi|agra|mathura|vrindavan": {
    title: "Uttar Pradesh Cultural Circuit (Varanasi / Agra)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Ahilya_Ghat_by_the_Ganges%2C_Varanasi.jpg/960px-Ahilya_Ghat_by_the_Ganges%2C_Varanasi.jpg",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Taj_Mahal_%28Edited%29.jpeg/960px-Taj_Mahal_%28Edited%29.jpeg"
    ],
    tightNote: "Under ₹{B} from Delhi, UP's cultural hubs are easily doable via overnight IRCTC Sleeper trains, riverside hostels, and walking tours.",
    d1: ["Arrive early, check into a ghat-side / Tajganj backpacker hostel.", "Explore Kashi Vishwanath Corridor & evening Dashashwamedh Ganga Aarti."],
    d2: ["Sunrise boat ride across the ghats, Sarnath excursion & kachori-jalebi breakfast."],
    d3: ["Explore local silk/handicraft lanes & board evening train back."],
    rows: [
      ["Delhi ↔ UP sleeper train (round trip)", 0.20],
      ["2 nights backpacker hostel", 0.24],
      ["Food & iconic street food (3 days)", 0.24],
      ["Shared boat ride & e-rickshaws", 0.18],
      ["Entry tickets & buffer", 0.14]
    ],
    tips: [
      "Take shared morning boats from Assi Ghat (₹100–₹150) instead of private boats.",
      "Walk along the interconnected ghats—almost everything is accessible on foot."
    ]
  },
  "amritsar|chandigarh": {
    title: "Amritsar & Punjab Heritage",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/The_Golden_Temple_of_Amritsar_7.jpg/960px-The_Golden_Temple_of_Amritsar_7.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, Amritsar is super budget-friendly with overnight trains, free Langar/sarai options, and shared autos to Wagah Border.",
    d1: ["Morning visit to Golden Temple, Jallianwala Bagh & Partition Museum.", "Walk Heritage Street & try authentic Amritsari kulcha."],
    d2: ["Afternoon shared auto/bus to Attari-Wagah Border Beating Retreat ceremony.", "Evening visit to Gobindgarh Fort."],
    d3: ["Morning Hall Bazaar shopping & catch afternoon Intercity/Sleeper back."],
    rows: [
      ["Delhi ↔ Amritsar train/bus (round trip)", 0.22],
      ["2 nights budget hostel / guesthouse", 0.24],
      ["Food & street snacks (3 days)", 0.22],
      ["Shared autos to Wagah Border & local", 0.18],
      ["Emergency buffer", 0.14]
    ],
    tips: [
      "Reach Wagah Border by 3:30 PM to get good gallery seats without paying agents.",
      "Golden Temple is open 24×7—visit late at night for a peaceful experience."
    ]
  },
  "goa|gokarna": {
    title: "Goa & Gokarna Coast",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Palolem_beach_goa.jpg/960px-Palolem_beach_goa.jpg"
    ],
    tightNote: "From Delhi, ₹{B} is tight because of long-distance train travel, so book Goa Express Sleeper early, stay in Anjuna/Palolem dorms, and use Kadamba buses or split scooty rent.",
    d1: ["Arrive in Madgaon/Thivim, check into a North Goa hostel.", "Explore Anjuna, Vagator & Chapora Fort sunset."],
    d2: ["Visit Fontainhas Latin Quarter in Panjim & Basilica of Bom Jesus.", "Take Kadamba bus down to Palolem/Agonda beach in South Goa."],
    d3: ["Morning beach swim, flea market walk & board return train."],
    rows: [
      ["Delhi ↔ Goa Sleeper train (round trip)", 0.30],
      ["2 nights beach backpacker hostel", 0.22],
      ["Food & local beach shacks/thalis (3 days)", 0.20],
      ["Kadamba buses / shared scooty + fuel", 0.16],
      ["Emergency reserve", 0.12]
    ],
    tips: [
      "Split one rented scooty (₹350/day) between 2 friends instead of using Goa taxis.",
      "Eat Goan fish/veg thalis at local eateries (₹120–₹180) instead of beachfront clubs."
    ]
  },
  "munnar|alleppey|kochi|kerala|ooty|kodaikanal": {
    title: "Kerala & Nilgiri Hills (Munnar / Ooty)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Munnar_hillstation_kerala.jpg/960px-Munnar_hillstation_kerala.jpg"
    ],
    tightNote: "Under ₹{B}, South India's tea hills are best explored using KSRTC/TNSTC state buses, Zostel dorms, and government ferry boats in Alleppey.",
    d1: ["Reach Ernakulam/Coimbatore, take scenic state bus up to Munnar/Ooty.", "Walk through lush tea estates & local spice markets."],
    d2: ["Visit Mattupetty Dam, Top Station / Doddabetta Peak via local bus.", "Sample fresh filter coffee & homemade chocolates."],
    d3: ["Take KSRTC bus to Alleppey for a ₹20 public SWTD backwater ferry ride before return train."],
    rows: [
      ["Sleeper train + KSRTC/TNSTC hill buses", 0.32],
      ["2 nights backpacker hostel", 0.22],
      ["South Indian meals & snacks (3 days)", 0.20],
      ["Local buses, tea museum & ferry tickets", 0.14],
      ["Emergency buffer", 0.12]
    ],
    tips: [
      "Use Kerala government SWTD passenger ferries in Alleppey (under ₹30) instead of ₹8,000 private houseboats!",
      "Book KSRTC window seats on the left side for the best valley views."
    ]
  },
  "hampi|coorg|mysore|pondicherry|puducherry": {
    title: "Hampi & Pondicherry Heritage Trail",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/Vittala_Temple_Stone_Chariot_Hampi.jpg/960px-Vittala_Temple_Stone_Chariot_Hampi.jpg"
    ],
    tightNote: "Under ₹{B}, Hampi and Pondicherry are dream budget destinations where renting a bicycle or moped lets you explore UNESCO ruins and French quarters for pennies.",
    d1: ["Arrive morning, check into a budget guesthouse/hostel.", "Explore Virupaksha Temple, Hemakuta Hill sunset / White Town French Promenade."],
    d2: ["Rent a bicycle (₹150/day) to cover Vittala Stone Chariot, Lotus Mahal / Auroville Matrimandir."],
    d3: ["Sunrise climb at Matanga Hill / Serenity Beach & catch evening train/bus back."],
    rows: [
      ["Sleeper train + state bus (round trip)", 0.30],
      ["2 nights hostel / homestay", 0.24],
      ["Food & local cafes (3 days)", 0.22],
      ["Bicycle/scooty rental & monument passes", 0.14],
      ["Emergency reserve", 0.10]
    ],
    tips: [
      "Cycle rentals cost ₹100–₹150/day and cover the entire Hampi or White Town circuit easily.",
      "Book Auroville Matrimandir viewing passes online 2–3 days in advance for free."
    ]
  },
  "darjeeling|gangtok|sikkim|kalimpong|kaziranga|tawang": {
    title: "North Bengal & Sikkim Himalayas (Darjeeling / Gangtok)",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Darjeeling_Himalayan_Railway_and_Kanchenjunga.jpg/960px-Darjeeling_Himalayan_Railway_and_Kanchenjunga.jpg"
    ],
    tightNote: "Under ₹{B} from Delhi, reaching NJP by Sleeper train and taking shared Sumos to Darjeeling/Gangtok keeps costs low while giving stunning Kanchenjunga views.",
    d1: ["Arrive at NJP, take a shared Sumo up to Darjeeling/Gangtok.", "Evening stroll at Mall Road / MG Marg & hot momos."],
    d2: ["Early morning Tiger Hill sunrise, Batasia Loop & Happy Valley Tea Estate.", "Explore local monasteries and viewpoints via shared taxis."],
    d3: ["Morning bakery breakfast & shared jeep back down to NJP for return train."],
    rows: [
      ["Delhi ↔ NJP Sleeper train (round trip)", 0.30],
      ["NJP ↔ Hills shared Sumo (round trip)", 0.14],
      ["2 nights backpacker hostel", 0.20],
      ["Food, thukpa & momos (3 days)", 0.16],
      ["Shared local cabs & buffer", 0.20]
    ],
    tips: [
      "Take shared Sumos directly from outside NJP station (₹250–₹350/seat) instead of private cabs.",
      "Carry voter ID / passport photos if applying for Sikkim permit at Rangpo."
    ]
  },
  "srinagar|gulmarg|pahalgam|kashmir|leh|ladakh": {
    title: "Kashmir & Ladakh Himalayas",
    photos: [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Dal_Lake_Hazratbal_Srinagar.jpg/960px-Dal_Lake_Hazratbal_Srinagar.jpg"
    ],
    tightNote: "From Delhi, ₹{B} is super tight for Kashmir/Ladakh—only feasible via Jammu Sleeper train + JKSRTC buses/shared Sumos and budget houseboats/hostels.",
    d1: ["Reach Jammu by Sleeper train, take shared Sumo to Srinagar.", "Evening walk along Dal Lake Boulevard & local Kashmiri wazwan/kahwa."],
    d2: ["Take shared cab/bus to Gulmarg or Pahalgam for snow/valley views.", "Split a 1-hour Shikara ride on Dal Lake among 4 friends."],
    d3: ["Visit Nishat/Shalimar Mughal Gardens & head back toward Jammu for return train."],
    rows: [
      ["Delhi ↔ Jammu Sleeper + shared Sumo", 0.34],
      ["2 nights budget hostel / shared houseboat", 0.22],
      ["Food (3 days local dhabas)", 0.18],
      ["Shared cab to Gulmarg/Pahalgam & Shikara", 0.16],
      ["Emergency reserve", 0.10]
    ],
    tips: [
      "Prepaid SIM cards from outside J&K do not work in Kashmir/Ladakh—get a local/postpaid SIM.",
      "Use JKSRTC buses and shared Sumos from Lal Chowk / Batamaloo stand."
    ]
  }
};

function generateRichIndianPlan(queryText) {
  const q = (queryText || "").trim();
  const low = q.toLowerCase();

  // Extract budget (₹1,500 to ₹50,000 supported), default ₹5,000
  const bMatch = q.match(/(?:₹|rs\.?|inr|budget|under|in|to|for|around)?\s*([1-9]\d{3,4})/i);
  const budget = bMatch ? Math.max(1500, Number(bMatch[1])) : 5000;
  const bStr = budget.toLocaleString("en-IN");

  let data = null;
  for (const key of Object.keys(INDIA_36_PLACES)) {
    if (new RegExp("\\b(" + key + ")\\b", "i").test(low)) {
      data = INDIA_36_PLACES[key];
      break;
    }
  }

  // Universal All-India Generator for ANY other city/state/UT in India
  if (!data) {
    const m = q.match(/(?:trip\s+(?:of|to|for)|plan\s+(?:for|of|to)?|visit|itinerary\s+(?:for|of)|go\s+to)\s+([a-zA-Z\s]{3,28}?)(?:\s+(?:in|under|within|for|to|with|budget|\d)|[?.!,]|$)/i);
    const placeName = (m && m[1]) ? m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()) : "Indian Weekend Getaway";
    data = {
      title: placeName + " (India)",
      photos: [
        "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Taj_Mahal_%28Edited%29.jpeg/960px-Taj_Mahal_%28Edited%29.jpeg",
        "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Amer_Fort%2C_Jaipur%2C_India.jpg/960px-Amer_Fort%2C_Jaipur%2C_India.jpg"
      ],
      tightNote: `With ₹${bStr} round trip, ${placeName} is doable as a smart backpacking trip using IRCTC Sleeper trains or state roadways buses, budget hostels, and shared local transit.`,
      d1: [`Reach ${placeName} by morning train/bus & check into a central budget hostel.`, "Explore the main heritage/nature landmark & local street food market on foot."],
      d2: ["Use shared autos, city buses, or a split rented scooty for top sightseeing spots.", "Catch sunset at the best local viewpoint & avoid expensive private cabs."],
      d3: ["Morning local market walk & board return overnight train/bus."],
      rows: [
        ["Round-trip Sleeper train / state bus", 0.30],
        ["1–2 nights budget hostel / homestay", 0.22],
        ["Food (3 days local eateries)", 0.20],
        ["Local shared transport & entry fees", 0.16],
        ["Emergency reserve", 0.12]
      ],
      tips: [
        "Travel in a group of 3–5 to split local shared auto/cab costs.",
        "Always keep ₹500–₹800 aside as an emergency buffer."
      ]
    };
  }

  let running = 0;
  const tableRows = data.rows.map((r, idx) => {
    const amt = idx === data.rows.length - 1 ? Math.max(200, budget - running) : Math.round(budget * r[1]);
    running += amt;
    return { label: r[0], amt };
  });

  return {
    heading: `${data.title} trip under ₹${bStr} 💚`,
    intro: data.tightNote.replace("{B}", bStr),
    photos: data.photos,
    days: [
      { title: "Day 1 – Arrival & Local Exploration", items: data.d1 },
      { title: "Day 2 – Main Sightseeing (Shared Transit)", items: data.d2 },
      { title: "Day 3 – Wrap-Up & Return", items: data.d3 }
    ],
    tableRows,
    total: budget,
    tips: data.tips
  };
}

async function askTripBotAI(room, userQuestion) {
  const plan = generateRichIndianPlan(userQuestion);

  if (GEMINI_API_KEY) {
    try {
      const prompt =
        "You are TripBot inside SafarSaathi. ONLY plan trips within INDIA. " +
        "Return ONLY valid JSON (no markdown fences) matching this exact schema for the user's Indian trip request: " +
        '{"heading":"...","intro":"honest 2-sentence budget reality check","d1":["bullet 1","bullet 2"],"d2":["bullet 1","bullet 2"],"d3":["bullet 1","bullet 2"],"tips":["tip 1","tip 2","tip 3"]}. ' +
        `User Request: "${userQuestion}"`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.65, maxOutputTokens: 500, responseMimeType: "application/json" }
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          if (parsed.heading) plan.heading = parsed.heading;
          if (parsed.intro) plan.intro = parsed.intro;
          if (Array.isArray(parsed.d1) && parsed.d1.length) plan.days[0].items = parsed.d1;
          if (Array.isArray(parsed.d2) && parsed.d2.length) plan.days[1].items = parsed.d2;
          if (Array.isArray(parsed.d3) && parsed.d3.length) plan.days[2].items = parsed.d3;
          if (Array.isArray(parsed.tips) && parsed.tips.length) plan.tips = parsed.tips;
        }
      }
    } catch (err) {
      console.log("[TripBot] Using curated All-India structured plan:", err.message);
    }
  }

  const textSummary =
    `### ${plan.heading}\n${plan.intro}\n\n` +
    plan.days.map((d) => `**${d.title}**\n` + d.items.map((x) => `• ${x}`).join("\n")).join("\n\n") +
    `\n\n**₹${plan.total.toLocaleString("en-IN")} Budget Breakdown:**\n` +
    plan.tableRows.map((r) => `• ${r.label}: ₹${r.amt.toLocaleString("en-IN")}`).join("\n") +
    `\n\n**What I'd Actually Recommend:**\n` +
    plan.tips.map((t) => `• ${t}`).join("\n");

  return { text: textSummary, plan };
}

app.post("/api/ai/plan", async (req, res) => {
  const prompt = (req.body.prompt || "").trim();
  if (!prompt) return res.status(400).json({ error: "Prompt required" });
  const result = await askTripBotAI({ messages: [] }, prompt);
  res.json(result);
});

/* ---------- Start Server ---------- */
connectDB().then(() => {
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SafarSaathi server running at http://localhost:${PORT}`);
    console.log(`Gemini AI TripBot: ${GEMINI_API_KEY ? "ENABLED (Key length: " + GEMINI_API_KEY.length + ")" : "FALLBACK MODE"}`);
  });
});