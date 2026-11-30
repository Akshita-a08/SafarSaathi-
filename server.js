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
server.listen(PORT, '0.0.0.0', () => {
    console.log(`SafarSaathi running on port ${PORT}`);
});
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

/* ---------- Start Server ---------- */
connectDB().then(() => {
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SafarSaathi server running at http://localhost:${PORT}`);
    console.log(`Gemini AI TripBot: ${GEMINI_API_KEY ? "ENABLED (Key length: " + GEMINI_API_KEY.length + ")" : "FALLBACK MODE"}`);
  });
});