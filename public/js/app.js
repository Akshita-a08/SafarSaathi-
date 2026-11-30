/* ---------- Storage & Helpers ---------- */
var mem = {};
function sget(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return mem[k] || null; } }
function sset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } }
function sdel(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
var $ = function (i) { return document.getElementById(i); };
function escH(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* ---------- Login token: kept PER BROWSER TAB (sessionStorage) ----------
   This lets two tabs be two different users (needed for group rooms).
   Other files can read the token with: window.getAuthToken() */
function tget() { try { return sessionStorage.getItem("ss_token"); } catch (e) { return mem.ss_token || null; } }
function tset(v) { try { sessionStorage.setItem("ss_token", v); } catch (e) { mem.ss_token = v; } }
function tdel() { try { sessionStorage.removeItem("ss_token"); sessionStorage.removeItem("ss_room"); } catch (e) { delete mem.ss_token; } }
window.getAuthToken = function () { return authToken || tget() || ""; };

/* ---------- Backend-Backed Auth ---------- */
var mode = "login";
var authToken = tget() || null;

function setMode(m) {
  mode = m;
  $("tLogin").setAttribute("aria-selected", m === "login");
  $("tReg").setAttribute("aria-selected", m === "reg");
  $("nameRow").classList.toggle("hidden", m === "login");
  $("go").textContent = m === "login" ? "Log in" : "Create account";
  $("err").textContent = "";
}
$("tLogin").onclick = function () { setMode("login"); };
$("tReg").onclick = function () { setMode("reg"); };

$("go").onclick = async function () {
  var em = $("em").value.trim().toLowerCase(), pw = $("pw").value, fn = $("fn").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(em)) { $("err").textContent = "Enter a valid email address."; return; }
  if (mode === "reg" && !fn) { $("err").textContent = "Enter your name."; return; }
  if (pw.length < 6) { $("err").textContent = "Password needs at least 6 characters."; return; }

  try {
    var endpoint = mode === "reg" ? "/api/auth/register" : "/api/auth/login";
    var res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fn, email: em, password: pw })
    });
    var data = await res.json();
    if (!res.ok) { $("err").textContent = data.error || "Authentication failed."; return; }
    authToken = data.token;
    tset(authToken);
    start(data.user, true);
  } catch (e) {
    $("err").textContent = "Server unreachable. Make sure node server.js is running.";
  }
};

$("out").onclick = function () { sdel("dg_session"); tdel(); location.reload(); };

/* ---------- Delhi & Outstation Travel Datasets ---------- */
var R = function (a, b) { return { lat: a, lng: b }; };
var ORIGINS = [
  { n: "IGI Airport", k: ["igi", "airport", "t3", "indira"], c: R(28.5562, 77.1000), m: "Airport (Airport Express)" },
  { n: "New Delhi Station", k: ["new delhi st", "ndls", "new delhi rail"], c: R(28.6425, 77.2194), m: "New Delhi" },
  { n: "Old Delhi Station", k: ["old delhi", "nzm", "delhi junction"], c: R(28.6616, 77.2276), m: "Chandni Chowk" },
  { n: "Anand Vihar", k: ["anand vihar", "isbt"], c: R(28.6469, 77.3159), m: "Anand Vihar" }
];
var PLACES = [
  { n: "Connaught Place", k: ["connaught", "cp"], c: R(28.6315, 77.2167), m: "Rajiv Chowk", f: 1.15 },
  { n: "India Gate", k: ["india gate", "kartavya"], c: R(28.6129, 77.2295), m: "Central Secretariat", f: 1.2 },
  { n: "Red Fort", k: ["red fort", "lal qila"], c: R(28.6562, 77.2410), m: "Lal Qila", f: 1 },
  { n: "Qutub Minar", k: ["qutub", "kutub"], c: R(28.5245, 77.1855), m: "Qutub Minar", f: 1 },
  { n: "Hauz Khas", k: ["hauz", "hkv"], c: R(28.5494, 77.2001), m: "Hauz Khas", f: 1.05 },
  { n: "Akshardham", k: ["akshardham"], c: R(28.6127, 77.2773), m: "Akshardham", f: 1 },
  { n: "Lotus Temple", k: ["lotus"], c: R(28.5535, 77.2588), m: "Kalkaji Mandir", f: 1 },
  { n: "Chandni Chowk", k: ["chandni"], c: R(28.6506, 77.2303), m: "Chandni Chowk", f: .9 },
  { n: "Saket", k: ["saket"], c: R(28.5245, 77.2066), m: "Saket", f: 1 },
  { n: "Cyber Hub Gurugram", k: ["cyber", "gurgaon", "gurugram"], c: R(28.4950, 77.0890), m: "Moulsari Avenue", f: 1.1 },
  { n: "Jama Masjid", k: ["jama", "masjid"], c: R(28.6507, 77.2334), m: "Jama Masjid", f: .9 },
  { n: "Humayun Tomb", k: ["humayun"], c: R(28.5933, 77.2507), m: "JLN Stadium", f: 1 },
  { n: "Gurudwara Bangla Sahib", k: ["bangla", "gurudwara", "gurdwara"], c: R(28.6264, 77.2092), m: "Patel Chowk", f: 1.1 },
  { n: "Lodhi Garden", k: ["lodhi"], c: R(28.5933, 77.2197), m: "Jor Bagh", f: 1.1 },
  { n: "Dilli Haat", k: ["dilli haat", "haat"], c: R(28.5733, 77.2090), m: "INA", f: 1 }
];
var CITIES = [
  { n: "Mumbai", k: ["mumbai", "bombay"], p: 4200, t: "2h 10m" },
  { n: "Bengaluru", k: ["bengaluru", "bangalore"], p: 5200, t: "2h 45m" },
  { n: "Kolkata", k: ["kolkata", "calcutta"], p: 4800, t: "2h 20m" },
  { n: "Jaipur", k: ["jaipur"], p: 2800, t: "1h 05m" },
  { n: "Hyderabad", k: ["hyderabad"], p: 4600, t: "2h 15m" },
  { n: "Chennai", k: ["chennai", "madras"], p: 5600, t: "2h 50m" }
];

var CITY_GUIDES = {
  jaipur: {
    name: "Jaipur (Pink City)",
    cost: "₹5,000 – ₹10,500/person (Editorial Est.)",
    spots: "Amber Fort, Hawa Mahal, Nahargarh Sunset Point, City Palace & Johari Bazaar",
    plan3d: "Day 1: Hawa Mahal, City Palace & Bapu Bazaar • Day 2: Amber Fort, Jal Mahal & Nahargarh Sunset • Day 3: Albert Hall Museum & return to Delhi (5 hrs).",
    pack: "Light cottons for daytime, sunglasses, comfortable walking shoes, and a light layer for winter evenings."
  },
  rishikesh: {
    name: "Rishikesh",
    cost: "₹4,200 – ₹8,500/person (Editorial Est.)",
    spots: "Shivpuri River Rafting, Laxman Jhula, Tapovan Cafes, Triveni Ghat Ganga Aarti & Neer Garh Waterfall",
    plan3d: "Day 1: Arrive in Tapovan, cafe hopping & Triveni Ghat Aarti • Day 2: 16 km River Rafting + cliff jumping & Beatles Ashram • Day 3: Neer Garh Waterfall & return to Delhi (5.5 hrs).",
    pack: "Quick-dry clothes for rafting, sturdy sandals/sneakers, sunscreen, and a light jacket for river breeze."
  },
  agra: {
    name: "Agra",
    cost: "₹3,500 – ₹7,500/person (Editorial Est.)",
    spots: "Taj Mahal (Sunrise), Agra Fort, Mehtab Bagh & Sadar Bazaar",
    plan3d: "Day 1: Yamuna Expressway drive, Agra Fort & Mehtab Bagh sunset • Day 2: Taj Mahal sunrise tour, local petha/chaat trail & return (3.5 hrs).",
    pack: "Breathable clothes, cap/sunglasses, and socks (required inside marble mausoleum)."
  },
  manali: {
    name: "Manali",
    cost: "₹7,500 – ₹14,500/person (Editorial Est.)",
    spots: "Solang Valley, Atal Tunnel & Sissu, Old Manali Cafes, Hadimba Temple & Jogini Waterfall",
    plan3d: "Day 1: Arrive, Hadimba Temple & Old Manali cafes • Day 2: Solang Valley snow/adventure + Atal Tunnel & Sissu • Day 3: Jogini Waterfall trek & overnight Volvo back.",
    pack: "Thermal innerwear, heavy fleece/puffer jacket, waterproof shoes, gloves, and moisturizer."
  },
  mussoorie: {
    name: "Mussoorie & Landour",
    cost: "₹5,500 – ₹11,000/person (Editorial Est.)",
    spots: "Landour Bakehouse, Lal Tibba, Gun Hill, Company Garden & George Everest Peak",
    plan3d: "Day 1: Mall Road walk & Gun Hill sunset • Day 2: Landour heritage trail, Char Dukan & Lal Tibba • Day 3: George Everest viewpoint & return to Delhi (7 hrs).",
    pack: "Warm sweater/windcheater, comfortable grip shoes for steep slopes, and a compact umbrella."
  },
  nainital: {
    name: "Nainital",
    cost: "₹5,200 – ₹10,000/person (Editorial Est.)",
    spots: "Naini Lake Boating, Snow View Point, Bhimtal, Sattal & Tibetan Market",
    plan3d: "Day 1: Naini Lake boating & Mall Road • Day 2: Snow View Point & Eco Cave Gardens • Day 3: Bhimtal/Sattal lake circuit & return (7 hrs).",
    pack: "Layered woollens, walking shoes, and light rain protection."
  },
  amritsar: {
    name: "Amritsar",
    cost: "₹4,000 – ₹8,500/person (Editorial Est.)",
    spots: "Golden Temple (Harmandir Sahib), Wagah-Attari Border Ceremony, Jallianwala Bagh & Hall Bazaar",
    plan3d: "Day 1: Golden Temple evening Palki Sahib & heritage food walk • Day 2: Jallianwala Bagh, Partition Museum & Wagah Border • Day 3: Gobindgarh Fort & Shatabdi back.",
    pack: "Headscarf/dupatta (mandatory at Golden Temple), modest comfortable outfits, and a warm shawl in winter."
  },
  shimla: {
    name: "Shimla",
    cost: "₹5,500 – ₹11,500/person (Editorial Est.)",
    spots: "The Ridge, Jakhoo Temple, Kufri & Kalka–Shimla Heritage Toy Train",
    plan3d: "Day 1: Kalka–Shimla Toy Train & The Ridge • Day 2: Kufri & Jakhoo Temple • Day 3: Lakkar Bazaar shopping & return (7.5 hrs).",
    pack: "Warm jacket, woollen cap, and cushioned sneakers for pedestrian-only Ridge walks."
  },
  udaipur: {
    name: "Udaipur",
    cost: "₹7,000 – ₹14,000/person (Editorial Est.)",
    spots: "Lake Pichola Boat Ride, City Palace, Ambrai Ghat & Sajjangarh Monsoon Palace",
    plan3d: "Day 1: City Palace & Lake Pichola sunset boat ride • Day 2: Sajjangarh Palace, Fateh Sagar & Ambrai Ghat dinner • Day 3: Bagore Ki Haveli & return.",
    pack: "Smart-casual breathable outfits, sunglasses, and a light shawl for lakeside evenings."
  }
};

function find(list, t) { t = t.toLowerCase(); for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].k.length; j++) if (t.indexOf(list[i].k[j]) > -1) return list[i]; return null; }
function num(t, d) { var m = t.match(/\d+/); return m ? Math.max(1, +m[0]) : d; }
function inr(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
function km(a, b) {
  var r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lng - a.lng) * r,
    x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 1.35;
}

/* ---------- 4 Main Chatbot Options ---------- */
function hello() {
  return [
    "Book a Cab",
    "Book a Hotel",
    "Book a Flight",
    "Group Discussion / Plan with Friends"
  ];
}

var anyPlace = function (t) { return find(ORIGINS, t) || find(PLACES, t); };
var FLOWS = {
  ride: {
    steps: [
      { key: "from", q: "Where are you starting from?", chips: ORIGINS.map(function (o) { return o.n; }), parse: anyPlace, bad: "Pick a starting point from the options." },
      { key: "to", q: "Where do you want to go in Delhi?", chips: PLACES.map(function (p) { return p.n; }), parse: function (t) { return find(PLACES, t); }, bad: "Try one of these popular spots." },
      { key: "when", q: "When do you want to travel?", chips: ["Now", "Today evening", "Tomorrow morning"], parse: function (t) { return t; } },
      { key: "pax", q: "How many people are travelling?", chips: ["1", "2", "3", "4"], parse: function (t) { return num(t, 1); } }
    ],
    done: ride
  },
  hotel: {
    steps: [
      { key: "area", q: "Which area of Delhi do you want to stay in?", chips: PLACES.map(function (p) { return p.n; }), parse: function (t) { return find(PLACES, t); }, bad: "Pick one of these areas." },
      { key: "checkin", q: "When do you want to check in?", chips: ["Today", "Tomorrow", "This weekend"], parse: function (t) { return t; } },
      { key: "nights", q: "How many nights?", chips: ["1", "2", "3", "5"], parse: function (t) { return num(t, 1); } },
      { key: "guests", q: "How many guests?", chips: ["1", "2", "3", "4"], parse: function (t) { return num(t, 1); } }
    ],
    done: hotel
  },
  flight: {
    steps: [
      { key: "city", q: "Which city are you flying from? (Destination: Delhi, DEL)", chips: CITIES.map(function (c) { return c.n; }), parse: function (t) { return find(CITIES, t); }, bad: "Pick one of these cities." },
      { key: "date", q: "What date do you want to fly?", chips: ["Tomorrow", "This weekend", "Next week"], parse: function (t) { return t; } },
      { key: "pax", q: "How many passengers?", chips: ["1", "2", "3", "4"], parse: function (t) { return num(t, 1); } }
    ],
    done: flight
  }
};

var flow = null, si = 0, ans = {}, last = [], bookings = [], user = null;

function ride(a) {
  var d = km(a.from.c, a.to.c), p = a.pax, cars = Math.ceil(p / 4);
  var metroFare = d <= 2 ? 10 : d <= 5 ? 20 : d <= 12 ? 30 : d <= 21 ? 40 : d <= 32 ? 50 : 60;
  var line = a.from.m + " → " + a.to.m;
  return {
    kind: "cab",
    meta: { from: a.from.n, to: a.to.n, km: d.toFixed(1) },
    title: a.from.n + " → " + a.to.n + " · " + d.toFixed(0) + " km · " + p + " traveller" + (p > 1 ? "s" : "") + " · " + a.when,
    opts: [
      { tier: "Premium", c: "var(--prem)", t: "Private sedan (Premier)", d: "Door to door, AC, driver waits. About " + Math.round(d * 3 + 12) + " min.", p: (220 + d * 24) * cars },
      { tier: "Affordable", c: "var(--norm)", t: "Cab Mini / Auto", d: "App-booked cab. About " + Math.round(d * 3.4 + 14) + " min.", p: (70 + d * 14) * (p > 3 ? 2 : Math.ceil(p / 3)) },
      { tier: "Cheapest", c: "var(--cheap)", t: "Delhi Metro + e-rickshaw", d: line + ". About " + Math.round(d * 2.3 + 25) + " min.", p: (metroFare + 25) * p }
    ]
  };
}
function hotel(a) {
  var f = a.area.f, n = a.nights, r = Math.ceil(a.guests / 2), mt = " Nearest metro: " + a.area.m + ".";
  return {
    kind: "hotel",
    meta: { area: a.area.n, nights: n, guests: a.guests },
    title: "Stay near " + a.area.n + " · " + (a.checkin ? "check-in " + a.checkin + " · " : "") + n + " night" + (n > 1 ? "s" : "") + " · " + a.guests + " guest" + (a.guests > 1 ? "s" : ""),
    opts: [
      { tier: "Premium", c: "var(--prem)", t: "5★ luxury hotel", d: "Pool, spa, breakfast included." + mt, p: 9500 * f * n * r },
      { tier: "Affordable", c: "var(--norm)", t: "3–4★ comfort hotel", d: "Clean AC rooms, Wi-Fi." + mt, p: 3800 * f * n * r },
      { tier: "Cheapest", c: "var(--cheap)", t: "Budget stay / hostel", d: "Simple private room or dorm bed." + mt, p: 1100 * f * n * r }
    ]
  };
}
function flight(a) {
  var c = a.city, p = a.pax;
  return {
    kind: "flight",
    meta: { fromCity: c.n, baseFare: c.p, pax: p },
    title: c.n + " → Delhi · " + a.date + " · " + p + " passenger" + (p > 1 ? "s" : ""),
    opts: [
      { tier: "Premium", c: "var(--prem)", t: "Full-service, flexible fare", d: c.t + ", meals, 25 kg bags.", p: c.p * 2.4 * p },
      { tier: "Affordable", c: "var(--norm)", t: "Full-service, saver fare", d: c.t + ", 15 kg bags.", p: c.p * 1.2 * p },
      { tier: "Cheapest", c: "var(--cheap)", t: "Low-cost carrier", d: c.t + ", cabin bag only.", p: c.p * p }
    ]
  };
}

/* ---------- Chat UI + Smart Hinglish & English AI Assistant ---------- */
function add(txt, who) { var d = document.createElement("div"); d.className = "m " + who; d.textContent = txt; $("thread").appendChild(d); scroll(); return d; }
function scroll() { var t = $("thread"); t.scrollTop = t.scrollHeight; }
function chips(list) {
  var d = $("dock"); d.innerHTML = "";
  list.forEach(function (c) {
    var b = document.createElement("button");
    b.className = "chip";
    b.textContent = c;
    b.onclick = function () { say(c); };
    d.appendChild(b);
  });
}
function bot(txt, ch, delay) {
  var el = add("", "bot");
  el.innerHTML = "<span class='dots'><i></i><i></i><i></i></span>";
  $("dock").innerHTML = "";
  setTimeout(function () { el.textContent = txt; if (ch) chips(ch); scroll(); }, delay === undefined ? 320 : delay);
}
function ask() { var s = FLOWS[flow].steps[si]; bot(s.q, s.chips); }

function cards(res) {
  var wrap = document.createElement("div"); wrap.className = "tiers"; last = res.opts;
  res.opts.forEach(function (o, i) {
    var c = document.createElement("div"); c.className = "tier"; c.style.setProperty("--c", o.c);
    c.innerHTML = "<h3></h3><div class='t'></div><div class='d'></div><div class='p'></div>";
    c.children[0].textContent = o.tier + " (Est.)";
    c.children[1].textContent = o.t;
    c.children[2].textContent = o.d;
    c.children[3].textContent = inr(o.p);
    var b = document.createElement("button");
    b.className = "btn";
    b.textContent = "Save " + o.tier.toLowerCase() + " plan";
    b.onclick = function () { book(i, res.title); };
    c.appendChild(b);
    wrap.appendChild(c);
  });
  $("thread").appendChild(wrap);

  var cmpBtn = document.createElement("button");
  cmpBtn.className = "btn full";
  cmpBtn.style.margin = "0 0 14px";
  if (res.kind === "cab") {
    cmpBtn.textContent = "🚕 Compare Routes & Apps (Uber vs Ola vs Rapido)";
    cmpBtn.onclick = function () { chatOpen(false); go("cab"); if (window.SafarCompare) SafarCompare.compareCabs(res.meta.from, res.meta.to, res.meta.km); };
  } else if (res.kind === "flight") {
    cmpBtn.textContent = "✈️ Compare Airlines & Flight Routes";
    cmpBtn.onclick = function () { chatOpen(false); go("flight"); if (window.SafarCompare) SafarCompare.compareFlights(res.meta.fromCity, res.meta.baseFare, res.meta.pax); };
  } else if (res.kind === "hotel") {
    cmpBtn.textContent = "🏨 Compare Stay Zones & Platforms";
    cmpBtn.onclick = function () { chatOpen(false); go("hotel"); if (window.SafarCompare) SafarCompare.compareHotels(res.meta.area, res.meta.nights, res.meta.guests); };
  }
  $("thread").appendChild(cmpBtn);
  scroll();
}

async function book(i, title) {
  var o = last[i], ref = "SS" + Math.random().toString(36).slice(2, 8).toUpperCase();
  var item = { ref: ref, title: title, tier: o.tier, t: o.t, p: o.p, ts: Date.now() };
  bookings.push(item);
  confetti();
  notify("Trip estimate saved: " + title + " (" + ref + ")");
  add("Save " + o.tier.toLowerCase() + ": " + o.t, "me");
  bot("Saved to your trip planner! Reference " + ref + ".\n" + title + "\n" + o.t + " · " + inr(o.p) + " (Estimated fare; no live payment taken).\n\nWhat would you like to do next?", hello());
  flow = null;
}

function reset() { flow = null; si = 0; ans = {}; }
function intent(t) {
  t = t.toLowerCase();
  if (/^group|friend|room|multiplayer|dosto|saath/.test(t)) return "group";
  if (/^book a hotel|\bhotel\b|\bstay\b|\broom\b|\bhostel\b|\brukna\b/.test(t)) return "hotel";
  if (/^book a flight|\bflight\b|\bfly\b|\bplane\b|\bair ?ticket\b/.test(t)) return "flight";
  if (/^book a cab|\bcab\b|\btaxi\b|\bola\b|\buber\b|\brapido\b|\bmetro\b|\bauto\b|\bpickup\b|\bdrop\b/.test(t)) return "ride";
  return null;
}

function startFlow(f, t) {
  flow = f; si = 0; ans = {};
  if (t) {
    var pl = find(PLACES, t);
    if (f === "ride" && pl) { ans.to = pl; var o = find(ORIGINS, t); if (o) ans.from = o; }
    if (f === "hotel" && pl) { ans.area = pl; si = 1; }
    if (f === "flight") { var c = find(CITIES, t); if (c) { ans.city = c; si = 1; } }
  }
  if (f === "ride" && ans.to && !ans.from) si = 0;
  ask();
}

function say(t) {
  t = t.trim(); if (!t) return;
  add(t, "me"); $("msg").value = "";
  var low = t.toLowerCase();

  if (/^(cancel|restart|start over|reset|menu|band karo|ruko)$/i.test(low) || (flow && /budget|jaipur|rishikesh|manali|agra|delhi travelling|ghoom|suggest|kahan/.test(low))) {
    reset();
  }

  if (!flow) {
    // 1. Hinglish / English Delhi Trip Planning ("5000 me delhi travelling")
    if (/delhi/.test(low) && !/\bcab\b|\btaxi\b|\bflight\b|\bhotel\b|\bmetro\b|\buber\b|\bola\b|\brapido\b/.test(low)) {
      var bMatch = low.match(/(\d{3,6})/);
      var bud = bMatch ? Number(bMatch[1]) : 5000;
      bot(
        "🇮🇳 Delhi Travel Plan (~₹" + bud.toLocaleString("en-IN") + " Budget):\n\n" +
        "• Day 1 (Heritage & Food — ~₹1,200): Red Fort → Jama Masjid → Chandni Chowk paratha/chaat trail → India Gate sunset.\n" +
        "• Day 2 (History & Cafes — ~₹1,500): Qutub Minar → Hauz Khas Village lake & cafes → Dilli Haat shopping.\n" +
        "• Smart Hack: Use Delhi Metro (₹10–₹60/ride) instead of cabs to save over ₹1,800!\n" +
        "• Stay (Est.): ₹1,100–₹2,200/night near Rajiv Chowk or Saket metro.\n\n" +
        "Kya aapko iske liye Cab, Hotel, ya Friends ke saath Group Room chahiye? Neeche tap karein:",
        hello()
      );
      return;
    }

    // 2. Cab / Uber / Ola / Rapido Comparison (ONLY when cab/app is asked)
    if (/\bcab\b|\btaxi\b|\buber\b|\bola\b|\brapido\b/.test(low) && /compare|cheapest|sasta|rate|fare|price|from|to|se|tak/.test(low)) {
      var p1 = find(ORIGINS, low) || ORIGINS[0];
      var p2 = find(PLACES, low) || PLACES[0];
      var dist = km(p1.c, p2.c);
      bot(
        "🚕 Cab & App Comparison (" + p1.n + " → " + p2.n + ", ~" + dist.toFixed(1) + " km):\n" +
        "• Rapido Bike: ~₹" + Math.round(25 + dist * 7) + " (Fastest solo)\n" +
        "• Rapido / Ola Auto: ~₹" + Math.round(35 + dist * 11) + " – ₹" + Math.round(40 + dist * 12) + "\n" +
        "• Ola / Uber Sedan: ~₹" + Math.round(85 + dist * 16) + " – ₹" + Math.round(92 + dist * 16.5) + "\n" +
        "• Delhi Metro: ~₹" + ((dist <= 12 ? 30 : 50) + 25) + " (Cheapest)",
        hello(),
        250
      );
      return;
    }

    // 3. Specific City Smart Guide (English + Hinglish)
    var matchedCityKey = Object.keys(CITY_GUIDES).find(function (k) { return low.indexOf(k) > -1; });
    if (matchedCityKey) {
      var g = CITY_GUIDES[matchedCityKey];
      bot(
        "🧭 " + g.name + " Complete Travel Guide\n" +
        "💰 Est. Budget: " + g.cost + "\n" +
        "📍 Must-Visit: " + g.spots + "\n" +
        "🗓️ 3-Day Plan: " + g.plan3d + "\n" +
        "🎒 Packing Tip: " + g.pack + "\n\n" +
        "Dosto ke saath plan karna ho toh 'Group Discussion / Plan with Friends' par click karein!",
        hello()
      );
      return;
    }

    // 4. Budget / Weekend / Hinglish General Queries
    var budgetMatch = low.match(/(\d{3,6})/);
    if (budgetMatch || /weekend|budget|cheap|sasta|getaway|suggest|batao|kahan|ghoom|trip|plan/.test(low)) {
      var cap = budgetMatch ? Number(budgetMatch[1]) : 6000;
      var picks = Object.keys(CITY_GUIDES).map(function (k) { return CITY_GUIDES[k]; }).filter(function (c) {
        var minCost = Number(c.cost.replace(/[^\d]/g, "").slice(0, 4));
        return minCost <= cap;
      });
      if (!picks.length) picks = [CITY_GUIDES.agra, CITY_GUIDES.rishikesh];
      bot(
        "💡 ₹" + cap.toLocaleString("en-IN") + " ke andar Best Trip Options (Editorial Est.):\n" +
        picks.slice(0, 4).map(function (c) { return "• " + c.name + " (" + c.cost + ") — " + c.spots.split(",")[0]; }).join("\n") +
        "\n\nKisi bhi city ka naam likhein (jaise 'Rishikesh 3 day plan') ya neeche se option chunein:",
        hello()
      );
      return;
    }

    // 5. Greeting / Casual Talk
    if (/^(hi|hello|hey|namaste|hii|kya haal|kaise ho)/.test(low)) {
      bot("Namaste! 🙏 Main SafarSaathi AI hoon. Aap mujhse Hindi, Hinglish ya English mein kuch bhi pooch sakte hain — jaise '5000 me Delhi trip', 'Jaipur best places', ya neeche se Cab / Hotel / Flight / Group Room chunein:", hello());
      return;
    }

    // 6. Core 4 Workflows
    var it = intent(t);
    if (it === "group") {
      chatOpen(false);
      go("groups");
      return;
    }
    if (it) { startFlow(it, t); return; }

    bot("Samajh gaya! Aap mujhse budget trip, kisi city ka plan (jaise Jaipur, Rishikesh, Manali), ya neeche diye 4 options mein se kuch bhi pooch sakte hain:", hello());
    return;
  }

  var s = FLOWS[flow].steps[si], v = s.parse(t);
  if (v === null || v === undefined || v === "") { bot(s.bad || "Could you clarify?", s.chips); return; }
  ans[s.key] = v; si++;
  var steps = FLOWS[flow].steps;
  while (si < steps.length && ans[steps[si].key]) si++;
  if (si < steps.length) { ask(); return; }
  var res = FLOWS[flow].done(ans); flow = null; present(res);
}

$("send").onclick = function () { say($("msg").value); };
$("msg").addEventListener("keydown", function (e) { if (e.key === "Enter") say($("msg").value); });
function present(res) {
  bot("Here are estimated options for " + res.title + " (final prices may differ):", null);
  setTimeout(function () { cards(res); bot("Compare providers above, save an option, or pick another workflow:", hello(), 250); }, 420);
}

/* ---------- Navigation & Pages ---------- */
var NAV = [
  ["explore", "🧭", "Explore"],
  ["groups", "👥", "Group Rooms"],
  ["flight", "✈️", "Flights"],
  ["hotel", "🏨", "Hotels"],
  ["cab", "🚕", "Cabs"],
  ["metro", "🚇", "Metro"],
  ["saathi", "🤝", "Find My Saathi"]
];
var curTab = "explore";
function markNav(t) { var n = $("nav"); if (!n) return; [].forEach.call(n.children, function (b) { b.setAttribute("aria-current", b.dataset.t === t); }); }
function buildNav() {
  var n = $("nav"); n.innerHTML = "";
  NAV.forEach(function (x) {
    var b = document.createElement("button");
    b.dataset.t = x[0]; b.textContent = x[1] + " " + x[2];
    b.onclick = function () { go(x[0]); };
    n.appendChild(b);
  });
}


function go(t) {
  curTab = t; markNav(t); $("side").scrollTop = 0; closeDrawer();
  if (t === "explore") renderHome();
  else if (t === "groups") SafarGroup.renderEntry();
  else if (t === "saathi" && window.SafarSaathiMatch) SafarSaathiMatch.render();
  else if (t === "flight") renderFlightsModule();
  else if (t === "hotel") renderHotelsModule();
  else if (t === "cab") renderCabsModule();
  else if (t === "metro") { renderPanel(t); dress(t); }
  else renderPage(t);
}

/* ---------- Rich Explore Catalog (6 Hero Slides + 5-6 Destinations per Category) ---------- */
var BLURB = {
  "Red Fort": "Mughal fort, evening sound and light show",
  "Qutub Minar": "13th-century minaret, about 72 m tall",
  "India Gate": "War memorial, lovely at sunset",
  "Humayun Tomb": "UNESCO Mughal garden tomb architecture",
  "Jama Masjid": "Historic 17th-century grand mosque",
  "Safdarjung Tomb": "Sandstone & marble garden mausoleum",
  "Chandni Chowk": "Old Delhi lanes: parathas, chaat and bazaars",
  "Connaught Place": "Colonial-era circle of cafes and shops",
  "Hauz Khas": "Lake, ruins and trendy rooftop cafes",
  "Dilli Haat": "Open-air regional food & craft bazaar",
  "Majnu Ka Tilla": "Tibetan colony famous for laphing & cafes",
  "Khan Market": "Boutique bakeries, bookstores & dining",
  "Saket": "Malls and Select Citywalk",
  "Sarojini Nagar": "Iconic street fashion & bargain hub",
  "Janpath Market": "Boho jewelry, handicrafts & Tibetan market",
  "Cyber Hub Gurugram": "Restaurants, pubs and nightlife in Gurugram",
  "Akshardham": "Huge temple complex with an evening water show",
  "Lotus Temple": "Calm lotus-shaped temple, free entry",
  "Gurudwara Bangla Sahib": "Golden dome, sarovar & community langar",
  "Chhatarpur Temple": "Sprawling marble temple architecture",
  "ISKCON Temple": "Spiritual complex & Vedic cultural center",
  "Rishikesh": "River rafting, Laxman Jhula & Ganga Aarti",
  "Jaipur": "Amber Fort, Hawa Mahal & Pink City bazaars",
  "Agra": "Taj Mahal sunrise & Yamuna Expressway drive",
  "Manali": "Solang Valley, Atal Tunnel & Old Manali cafes",
  "Mussoorie": "Landour Bakehouse, Lal Tibba & misty hills",
  "Nainital": "Naini Lake boating & Kumaon viewpoints"
};

var IDEAS = {
  history: ["Red Fort", "Qutub Minar", "India Gate", "Humayun Tomb", "Jama Masjid", "Safdarjung Tomb"],
  food: ["Chandni Chowk", "Connaught Place", "Hauz Khas", "Dilli Haat", "Majnu Ka Tilla", "Khan Market"],
  shopping: ["Connaught Place", "Chandni Chowk", "Saket", "Sarojini Nagar", "Janpath Market", "Cyber Hub Gurugram"],
  spiritual: ["Akshardham", "Lotus Temple", "Gurudwara Bangla Sahib", "Chhatarpur Temple", "ISKCON Temple"],
  getaways: ["Rishikesh", "Jaipur", "Agra", "Manali", "Mussoorie", "Nainital"]
};

var RLABEL = {
  history: "🏛️ History & monuments",
  food: "🍜 Food & street food",
  shopping: "🛍️ Shopping & markets",
  spiritual: "🛕 Temples & spiritual",
  getaways: "🏔️ Weekend Getaways from Delhi"
};

var SC = {
  gate: { bg: "linear-gradient(#ff9a5a,#f9d38a)", svg: "<circle cx='150' cy='45' r='16' fill='#fff3c4'/><rect y='120' width='200' height='30' fill='#4c7a3f'/><rect x='70' y='46' width='60' height='74' fill='#d1a577'/>" },
  fort: { bg: "linear-gradient(#f6b98a,#fde7c8)", svg: "<rect y='122' width='200' height='28' fill='#8a8f5a'/><rect x='14' y='70' width='172' height='52' fill='#b5412f'/>" },
  city: { bg: "linear-gradient(#4b5fd6,#a9b6ff)", svg: "<rect x='10' y='80' width='30' height='70' fill='#1f2a6b'/><rect x='78' y='60' width='34' height='90' fill='#1f2a6b'/>" }
};
var PSCENE = { "India Gate": "gate", "Red Fort": "fort" };

/* NOTE: titles here are plain text (NOT pre-encoded). getPhoto() encodes them itself.
   The old "Humayun%27s_Tomb" got double-encoded and failed, which caused the blue boxes. */
var WT = {
  "Red Fort": "Red_Fort",
  "India Gate": "India_Gate",
  "Qutub Minar": "Qutb_Minar",
  "Lotus Temple": "Lotus_Temple",
  "Chandni Chowk": "Chandni_Chowk",
  "Akshardham": "Akshardham_(Delhi)",
  "Connaught Place": "Connaught_Place,_New_Delhi",
  "Hauz Khas": "Hauz_Khas_Village",
  "Saket": "Select_Citywalk",
  "Cyber Hub Gurugram": "Cyber_Hub",
  "Humayun Tomb": "Humayun's_Tomb",
  "Jama Masjid": "Jama_Masjid,_Delhi",
  "Safdarjung Tomb": "Safdarjung's_Tomb",
  "Dilli Haat": "Dilli_Haat",
  "Majnu Ka Tilla": "Majnu-ka-tilla",
  "Khan Market": "Khan_Market",
  "Sarojini Nagar": "Sarojini_Nagar",
  "Janpath Market": "Janpath",
  "Gurudwara Bangla Sahib": "Gurudwara_Bangla_Sahib",
  "Chhatarpur Temple": "Chhatarpur_Temple",
  "ISKCON Temple": "ISKCON_Temple_Delhi",
  "Rishikesh": "Rishikesh",
  "Jaipur": "Hawa_Mahal",
  "Agra": "Taj_Mahal",
  "Manali": "Manali,_Himachal_Pradesh",
  "Mussoorie": "Mussoorie",
  "Nainital": "Nainital"
};

var DIRECT_IMG = {
  "Agra": "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=80",
  "Red Fort": "https://lh3.googleusercontent.com/grass-cs/AABkmLfadu_ZRmc5fSr6aYIP-EGKLYJiT3viQaJDhcSXnJGJL0nfDMvHyLoTIOkUbcb6_XAP2wFINwVSN1t-E08ZoCDVQohBtaJQil6Y1aHyMEiEwUj0HuhEujrTyyZeXfGwY6inhpFfL8PP2QcD=w270-h312-n-k-no",
  "Jaipur": "https://lh3.googleusercontent.com/grass-cs/AABkmLc8UkIt_wEyvkjPWlf8RJVyj60Wbf91V1e0Nm3KSBMUre7nfRsgX87C8y36Nwvs-z2YBIwm3Y0csFFCXZmCj-yMTRH_hHYz6hIaFcOo-Mho1SyOm5t1PkNdQtDC0HHU73B22pFn=w289-h312-n-k-no",
  "Rishikesh": "https://lh3.googleusercontent.com/grass-cs/AABkmLd_YrznHbbG1UthP2DKJQoz1S2fhdQij6HIQOYBXri-JieV3n1VQBMMBHRaW0I9QAtLnkYlyFRwnN-DLOaxbVMzKK2tP7Atob0sLBGEqHI4uf5eDraqNDNgzlPsOk_fvULeIMdJ=w289-h312-n-k-no",
  "Manali": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
  "India Gate": "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=80"
};

var PH = {}, PQ = {};
function sized(u, s) { return u && u.replace(/\/\d+px-/, "/" + s + "px-"); }
function getPhoto(n, s, cb) {
  if (PH[n] !== undefined) { cb(sized(PH[n], s), PH[n]); return; }
  (PQ[n] = PQ[n] || fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(WT[n] || n))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { return d && d.thumbnail ? d.thumbnail.source : (DIRECT_IMG[n] || null); })
    .catch(function () { return DIRECT_IMG[n] || null; }))
    .then(function (u) { PH[n] = u; cb(sized(u, s), u); });
}
function photoFallback(img) {
  var w = img.dataset.w;
  if (!w) {
    img.dataset.w = "1";
    getPhoto(img.dataset.n, +img.dataset.s, function (u, raw) {
      img.dataset.raw = raw || "";
      if (u) img.src = u;
      else if (DIRECT_IMG[img.dataset.n]) img.src = DIRECT_IMG[img.dataset.n];
      else img.remove();
    });
    return;
  }
  if (DIRECT_IMG[img.dataset.n] && img.src !== DIRECT_IMG[img.dataset.n]) {
    img.src = DIRECT_IMG[img.dataset.n];
    return;
  }
  img.remove();
}
function placeCard(n, fn, big) {
  var sc = SC[PSCENE[n] || "city"], e = document.createElement(fn ? "button" : "div");
  e.className = "pc";
  var initSrc = (big && DIRECT_IMG[n]) ? DIRECT_IMG[n] : ("images/" + n.toLowerCase().replace(/ /g, "-") + ".jpg");
  e.innerHTML = "<div class='art' style='background:" + sc.bg + "'><svg viewBox='0 0 200 150'>" + sc.svg + "</svg></div>" +
    "<img alt='" + n + "' referrerpolicy='no-referrer' data-n='" + n + "' data-s='" + (big ? 960 : 500) + "' src='" + initSrc + "' onerror='photoFallback(this)'>" +
    "<div class='cap'><b></b><small></small></div>";
  e.querySelector("b").textContent = n;
  e.querySelector("small").textContent = BLURB[n] || "";
  if (fn) e.onclick = fn;
  return e;
}

/* ---------- 3-Tier Booking + Route & Provider Comparison Panels ---------- */
function fmt(v) { return v ? new Date(v + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Today"; }
function opt(l) { return l.map(function (x) { return "<option>" + x.n + "</option>"; }).join(""); }
function nums(a, b) { var s = ""; for (var i = a; i <= b; i++) s += "<option>" + i + "</option>"; return s; }
function sel(id, lb, h) { return "<label for='" + id + "'>" + lb + "</label><select id='" + id + "'>" + h + "</select>"; }
function dt(id, lb, d) { return "<label for='" + id + "'>" + lb + "</label><input type='date' id='" + id + "' min='" + d + "' value='" + d + "'>"; }
function byName(l, v) { return l.filter(function (x) { return x.n === v; })[0]; }
function quick(sum, res) { reset(); chatOpen(true); add(sum, "me"); present(res); }

function renderPanel(tab) {
  var p = $("panel"), today = new Date().toISOString().slice(0, 10);
  p.className = "";
  p.style.maxWidth = "1160px";
  p.style.margin = "0 auto";

  if (tab === "flight") {
    p.innerHTML =
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;box-shadow:0 8px 24px rgba(15,23,42,.05)'>" +
      "<h2 style='margin:0'>✈️ Flights to Delhi</h2><p class='hint' style='margin:2px 0 12px'>Compare Cheapest, Affordable & Premium tiers, flight routes, and book directly on official airline sites.</p>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;align-items:end'>" +
      "<div>" + sel("f1", "From", opt(CITIES)) + "</div>" +
      "<div>" + dt("f2", "Date", today) + "</div>" +
      "<div>" + sel("f3", "Passengers", nums(1, 6)) + "</div>" +
      "<div><button class='btn full' id='cmpF' style='margin:0;background:#0369a1;color:#fff'>Compare Flights & Routes</button></div>" +
      "</div></div><div id='inlineCompareBox'></div>";

    var runF = function () {
      var c = byName(CITIES, $("f1").value);
      if (window.SafarCompare) SafarCompare.compareFlights(c.n, c.p, +$("f3").value);
    };
    $("cmpF").onclick = runF;
    $("f1").onchange = runF;
    $("f3").onchange = runF;
    runF();
  } else if (tab === "hotel") {
    p.innerHTML =
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;box-shadow:0 8px 24px rgba(15,23,42,.05)'>" +
      "<h2 style='margin:0'>🏨 Hotels in Delhi</h2><p class='hint' style='margin:2px 0 12px'>Compare Cheapest, Affordable & Premium stays, transit zones, and book directly.</p>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;align-items:end'>" +
      "<div>" + sel("h1", "Area", opt(PLACES)) + "</div>" +
      "<div>" + dt("h2", "Check-in", today) + "</div>" +
      "<div>" + sel("h3", "Nights", nums(1, 7)) + "</div>" +
      "<div>" + sel("h4", "Guests", nums(1, 6)) + "</div>" +
      "<div><button class='btn full' id='cmpH' style='margin:0;background:#0369a1;color:#fff'>Compare Hotels & Zones</button></div>" +
      "</div></div><div id='inlineCompareBox'></div>";

    var runH = function () {
      if (window.SafarCompare) SafarCompare.compareHotels($("h1").value, +$("h3").value, +$("h4").value);
    };
    $("cmpH").onclick = runH;
    $("h1").onchange = runH;
    $("h3").onchange = runH;
    $("h4").onchange = runH;
    runH();
  } else if (tab === "metro") {
    p.style.maxWidth = "860px";
    p.innerHTML = "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px'>" +
      "<h2 style='margin-top:0'>🚇 Delhi Metro & DMRC Network Map</h2><p class='hint'>Fast, traffic-free routes with schematic DMRC map.</p>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end'>" +
      "<div>" + sel("m1", "From", opt(ORIGINS) + opt(PLACES)) + "</div>" +
      "<div>" + sel("m2", "To", opt(PLACES)) + "</div>" +
      "<div>" + sel("m3", "Travellers", nums(1, 6)) + "</div>" +
      "<div><button class='btn full' id='go2' style='margin:0;background:#0369a1;color:#fff'>Show Metro Route</button></div></div>" +
      "<div class='err' id='cerr'></div>" +
      "</div><div id='metroMapBox'></div>";

    var drawMetroRoute = function () {
      var f = byName(ORIGINS.concat(PLACES), $("m1").value), t = byName(PLACES, $("m2").value);
      if (f === t) { $("cerr").textContent = "Pick a different start and end point."; return; }
      $("cerr").textContent = "";
      var r = ride({ from: f, to: t, when: "Metro", pax: +$("m3").value });
      var metroOpt = r.opts[2];
      $("metroMapBox").innerHTML = renderDMRCMap(f, t, metroOpt.d, inr(metroOpt.p));
    };

    drawMetroRoute();
    $("go2").onclick = drawMetroRoute;
    $("m1").onchange = drawMetroRoute;
    $("m2").onchange = drawMetroRoute;
  } else {
    p.innerHTML =
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;box-shadow:0 8px 24px rgba(15,23,42,.05)'>" +
      "<h2 style='margin:0'>🚕 Cabs & Rides</h2><p class='hint' style='margin:2px 0 12px'>Compare Cheapest, Affordable & Premium tiers, road/metro routes, and book directly.</p>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;align-items:end'>" +
      "<div>" + sel("c1", "From", opt(ORIGINS) + opt(PLACES)) + "</div>" +
      "<div>" + sel("c2", "To", opt(PLACES)) + "</div>" +
      "<div>" + sel("c3", "When", "<option>Now</option><option>Today evening</option>") + "</div>" +
      "<div>" + sel("c4", "Passengers", nums(1, 6)) + "</div>" +
      "<div><button class='btn full' id='cmpC' style='margin:0;background:#0369a1;color:#fff'>Compare Rides & Routes</button></div>" +
      "</div><div class='err' id='cerr'></div></div><div id='inlineCompareBox'></div>";

    var runC = function () {
      var f = byName(ORIGINS.concat(PLACES), $("c1").value), t = byName(PLACES, $("c2").value);
      if (f === t) { $("cerr").textContent = "Pick a different start and end point."; return; }
      $("cerr").textContent = "";
      if (window.SafarCompare) SafarCompare.compareCabs(f.n, t.n, km(f.c, t.c).toFixed(1));
    };
    $("cmpC").onclick = runC;
    $("c1").onchange = runC;
    $("c2").onchange = runC;
    runC();
  }
}
function dress() {}

function renderHome() {
  var p = $("panel"); p.className = ""; p.style.maxWidth = ""; p.innerHTML = "";
  var w = document.createElement("section"); w.className = "hero2";
  var names = ["Agra", "Red Fort", "Jaipur", "Rishikesh", "Manali", "India Gate"], i = 0;
  w.innerHTML = "<div class='hs'></div><div class='hd'></div><div class='ht'>" +
    "<span id='heroSpotBadge' style='display:inline-block;width:fit-content;background:rgba(255,255,255,.18);backdrop-filter:blur(6px);padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px'>📍 Featured: Taj Mahal, Agra</span>" +
    "<h1>SafarSaathi · Your Journey, Planned Together</h1>" +
    "<p>Explore Delhi & weekend getaways, compare fares, or plan live with friends.</p></div>";
  var hs = w.querySelector(".hs"), hd = w.querySelector(".hd");
  function show(k) {
    i = k;
    [].forEach.call(hs.children, function (c, j) { c.classList.toggle("on", j === k); });
    [].forEach.call(hd.children, function (d, j) { d.classList.toggle("on", j === k); });
    var badge = document.getElementById("heroSpotBadge");
    if (badge) badge.textContent = "📍 Featured: " + names[k] + " — " + (BLURB[names[k]] || "");
  }
  names.forEach(function (n, k) {
    var c = placeCard(n, function () { chatOpen(true); say(n + " trip plan"); }, true);
    c.classList.add("slide2"); if (!k) c.classList.add("on"); hs.appendChild(c);
    var d = document.createElement("button"); if (!k) d.className = "on"; d.onclick = function () { show(k); }; hd.appendChild(d);
  });
  setInterval(function () { if (document.body.contains(w)) show((i + 1) % names.length); }, 3500);
  p.appendChild(w);
  Object.keys(RLABEL).forEach(function (k) {
    var row = document.createElement("section"); row.className = "row";
    row.innerHTML = "<div class='rh'><h2>" + RLABEL[k] + "</h2><small>Tap any destination to plan</small></div><div class='rs'></div>";
    var s = row.querySelector(".rs");
    IDEAS[k].forEach(function (n) {
      s.appendChild(placeCard(n, function () {
        chatOpen(true);
        say(k === "getaways" ? (n + " trip plan") : ("Cab to " + n));
      }));
    });
    p.appendChild(row);
  });
}

var notes = [];
function notify(t) { notes.unshift({ t: t, ts: Date.now(), r: 0 }); sset("ss_n_" + user.email, notes); badge(); }
function badge() { var c = notes.filter(function (n) { return !n.r; }).length; var b = $("nbd"); if (b) { b.textContent = c; b.classList.toggle("hidden", !c); } }
function openDrawer() { $("drawer").classList.add("open"); $("scrim").classList.add("show"); }
function closeDrawer() { $("drawer").classList.remove("open"); $("scrim").classList.remove("show"); }
$("burger").onclick = openDrawer; $("scrim").onclick = closeDrawer;
[].forEach.call(document.querySelectorAll(".di[data-g]"), function (b) { b.onclick = function () { go(b.dataset.g); }; });
$("dprof").onclick = function () { go("profile"); };
$("dout").onclick = function () { sdel("dg_session"); tdel(); location.reload(); };

function renderPage(k) {
  var p = $("panel"); p.className = ""; p.style.maxWidth = "";
  p.innerHTML = "<div class='pgh'><h1>" + k.toUpperCase() + "</h1></div><div class='pgc' id='pgc'></div>";
  var c = $("pgc");
  if (k === "history") c.innerHTML = bookings.length ? bookings.map(function (b) { return "<div class='bk'><div><b>" + b.tier + " · " + b.t + "</b><small>" + b.title + " · Ref " + b.ref + "</small></div><div class='st'><div class='pr'>" + inr(b.p) + "</div></div></div>"; }).join("") : "<p>No saved trip estimates yet.</p>";
  else if (k === "notes") { c.innerHTML = notes.map(function (n) { return "<div class='nt'>" + escH(n.t) + "</div>"; }).join(""); notes.forEach(function (n) { n.r = 1; }); sset("ss_n_" + user.email, notes); badge(); }
  else if (k === "profile") c.innerHTML = "<p><b>Name:</b> " + escH(user.name) + "</p><p><b>Email:</b> " + escH(user.email) + "</p><p><b>Saved Estimates:</b> " + bookings.length + "</p>";
  else c.innerHTML = "<p>Thank you for using SafarSaathi!</p>";
}

function chatOpen(o) { $("chat").classList.toggle("open", o); document.body.classList.toggle("chatopen", o); if (o) { $("msg").focus(); scroll(); } }
$("planBtn").onclick = function () { chatOpen(true); };
$("chatX").onclick = function () { chatOpen(false); };
$("theme").onclick = function () { var d = document.documentElement, dark = d.getAttribute("data-theme") === "dark"; d.setAttribute("data-theme", dark ? "light" : "dark"); $("theme").textContent = dark ? "🌙" : "☀️"; };
function confetti() { var E = ["🎉", "🧭", "✈️", "🏨", "⭐"]; for (var i = 0; i < 20; i++) { var s = document.createElement("span"); s.className = "cf"; s.textContent = E[i % 5]; s.style.left = Math.random() * 100 + "vw"; document.body.appendChild(s); setTimeout(s.remove.bind(s), 2200); } }

var si2 = 0;
function drawSlide() { var n = PLACES[si2 % PLACES.length].n; if ($("slide")) { $("slide").innerHTML = ""; $("slide").appendChild(placeCard(n, null)); } }
drawSlide(); setInterval(function () { si2++; drawSlide(); }, 3500);

$("waBtn").onclick = function () { $("wa").classList.toggle("hidden"); if (!$("wam").children.length) { var d = document.createElement("div"); d.className = "wb bot"; d.textContent = "Namaste! I'm Chotu from SafarSaathi."; $("wam").appendChild(d); } };
$("waX").onclick = function () { $("wa").classList.add("hidden"); };
$("was").onclick = function () { var t = $("wai").value.trim(); if (!t) return; var m = document.createElement("div"); m.className = "wb me"; m.textContent = t; $("wam").appendChild(m); $("wai").value = ""; setTimeout(function () { var r = document.createElement("div"); r.className = "wb bot"; r.textContent = "Click 'Plan my trip' or 'Find My Saathi' to get started!"; $("wam").appendChild(r); }, 350); };

/* ---------- Interactive DMRC Delhi Metro Network Map ---------- */
var STATION_COORDS = {
  "Airport (Airport Express)": { x: 95, y: 270, line: "Airport Express (Orange)", color: "#f97316" },
  "New Delhi": { x: 255, y: 155, line: "Yellow / Airport Express", color: "#eab308" },
  "Chandni Chowk": { x: 255, y: 105, line: "Yellow Line", color: "#eab308" },
  "Anand Vihar": { x: 485, y: 185, line: "Blue / Pink Line", color: "#2563eb" },
  "Rajiv Chowk": { x: 255, y: 195, line: "Yellow & Blue Interchange", color: "#2563eb" },
  "Central Secretariat": { x: 255, y: 235, line: "Yellow & Violet Interchange", color: "#7c3aed" },
  "Lal Qila": { x: 315, y: 115, line: "Violet Line", color: "#7c3aed" },
  "Qutub Minar": { x: 215, y: 365, line: "Yellow Line", color: "#eab308" },
  "Hauz Khas": { x: 235, y: 315, line: "Yellow & Magenta Interchange", color: "#db2777" },
  "Akshardham": { x: 405, y: 225, line: "Blue Line", color: "#2563eb" },
  "Kalkaji Mandir": { x: 355, y: 325, line: "Violet & Magenta Interchange", color: "#db2777" },
  "Saket": { x: 235, y: 345, line: "Yellow Line", color: "#eab308" },
  "Moulsari Avenue": { x: 115, y: 385, line: "Rapid Metro / Yellow", color: "#eab308" },
  "Jama Masjid": { x: 315, y: 140, line: "Violet Line", color: "#7c3aed" },
  "JLN Stadium": { x: 315, y: 265, line: "Violet Line", color: "#7c3aed" },
  "Patel Chowk": { x: 255, y: 215, line: "Yellow Line", color: "#eab308" },
  "Jor Bagh": { x: 255, y: 265, line: "Yellow Line", color: "#eab308" },
  "INA": { x: 255, y: 290, line: "Yellow & Pink Interchange", color: "#ec4899" }
};

function renderDMRCMap(fromPlace, toPlace, routeSummary, fareText) {
  var s1 = STATION_COORDS[fromPlace.m] || { x: 120, y: 260, line: "DMRC Network", color: "#f97316" };
  var s2 = STATION_COORDS[toPlace.m] || { x: 255, y: 195, line: "DMRC Network", color: "#2563eb" };

  var svgMap =
    "<svg viewBox='0 0 560 420' style='width:100%;height:auto;background:#0f172a;border-radius:14px;border:1px solid var(--line);display:block'>" +
    "<defs><pattern id='grid' width='28' height='28' patternUnits='userSpaceOnUse'><path d='M 28 0 L 0 0 0 28' fill='none' stroke='rgba(255,255,255,0.05)' stroke-width='1'/></pattern></defs>" +
    "<rect width='560' height='420' fill='url(#grid)'/>" +
    "<text x='18' y='28' fill='#fff' font-size='14' font-weight='700'>DMRC DELHI METRO NETWORK MAP (SCHEMATIC)</text>" +
    "<text x='18' y='45' fill='#94a3b8' font-size='11'>Highlighted Route: " + fromPlace.m + " → " + toPlace.m + "</text>" +
    "<polyline points='255,65 255,355 115,385' fill='none' stroke='#eab308' stroke-width='5' stroke-linecap='round' opacity='0.75'/>" +
    "<polyline points='65,195 255,195 405,225 485,185' fill='none' stroke='#2563eb' stroke-width='5' stroke-linecap='round' opacity='0.75'/>" +
    "<polyline points='315,95 315,265 355,325 385,385' fill='none' stroke='#7c3aed' stroke-width='5' stroke-linecap='round' opacity='0.75'/>" +
    "<polyline points='95,270 185,215 255,155' fill='none' stroke='#f97316' stroke-width='5' stroke-dasharray='8,4' stroke-linecap='round' opacity='0.85'/>" +
    "<polyline points='135,315 235,315 355,325 455,295' fill='none' stroke='#db2777' stroke-width='4' stroke-linecap='round' opacity='0.75'/>" +
    "<polyline points='115,105 255,105 445,105' fill='none' stroke='#ef4444' stroke-width='4' stroke-linecap='round' opacity='0.65'/>" +
    "<line x1='" + s1.x + "' y1='" + s1.y + "' x2='" + s2.x + "' y2='" + s2.y + "' stroke='#38bdf8' stroke-width='6' stroke-dasharray='6,6'/>" +
    "<circle cx='255' cy='195' r='7' fill='#fff' stroke='#2563eb' stroke-width='3'/><text x='266' y='192' fill='#e2e8f0' font-size='10' font-weight='600'>Rajiv Chowk (CP)</text>" +
    "<circle cx='255' cy='155' r='6' fill='#fff' stroke='#f97316' stroke-width='3'/><text x='266' y='152' fill='#e2e8f0' font-size='10'>New Delhi</text>" +
    "<circle cx='255' cy='105' r='5' fill='#fff' stroke='#eab308' stroke-width='2'/><text x='265' y='102' fill='#cbd5e1' font-size='9.5'>Chandni Chowk</text>" +
    "<circle cx='315' cy='115' r='5' fill='#fff' stroke='#7c3aed' stroke-width='2'/><text x='325' y='115' fill='#cbd5e1' font-size='9.5'>Lal Qila</text>" +
    "<circle cx='405' cy='225' r='5' fill='#fff' stroke='#2563eb' stroke-width='2'/><text x='413' y='238' fill='#cbd5e1' font-size='9.5'>Akshardham</text>" +
    "<circle cx='485' cy='185' r='6' fill='#fff' stroke='#2563eb' stroke-width='2'/><text x='438' y='173' fill='#cbd5e1' font-size='9.5'>Anand Vihar</text>" +
    "<circle cx='235' cy='315' r='6' fill='#fff' stroke='#db2777' stroke-width='3'/><text x='165' y='308' fill='#cbd5e1' font-size='9.5'>Hauz Khas</text>" +
    "<circle cx='355' cy='325' r='6' fill='#fff' stroke='#db2777' stroke-width='2'/><text x='365' y='328' fill='#cbd5e1' font-size='9.5'>Kalkaji Mandir</text>" +
    "<circle cx='215' cy='365' r='5' fill='#fff' stroke='#eab308' stroke-width='2'/><text x='225' y='368' fill='#cbd5e1' font-size='9.5'>Qutub Minar</text>" +
    "<circle cx='95' cy='270' r='6' fill='#fff' stroke='#f97316' stroke-width='3'/><text x='24' y='288' fill='#fdba74' font-size='9.5' font-weight='600'>IGI Airport (T3)</text>" +
    "<circle cx='" + s1.x + "' cy='" + s1.y + "' r='10' fill='#22c55e' stroke='#fff' stroke-width='2.5'/>" +
    "<text x='" + (s1.x + 12) + "' y='" + (s1.y - 8) + "' fill='#4ade80' font-size='11' font-weight='700'>START: " + fromPlace.m + "</text>" +
    "<circle cx='" + s2.x + "' cy='" + s2.y + "' r='10' fill='#ef4444' stroke='#fff' stroke-width='2.5'/>" +
    "<text x='" + (s2.x + 12) + "' y='" + (s2.y + 14) + "' fill='#fca5a5' font-size='11' font-weight='700'>END: " + toPlace.m + "</text>" +
    "<rect x='14' y='392' width='532' height='22' rx='6' fill='rgba(255,255,255,0.06)'/>" +
    "<text x='24' y='407' fill='#eab308' font-size='10' font-weight='700'>● Yellow</text>" +
    "<text x='82' y='407' fill='#3b82f6' font-size='10' font-weight='700'>● Blue</text>" +
    "<text x='132' y='407' fill='#a855f7' font-size='10' font-weight='700'>● Violet</text>" +
    "<text x='190' y='407' fill='#f97316' font-size='10' font-weight='700'>● Airport Exp</text>" +
    "<text x='275' y='407' fill='#ec4899' font-size='10' font-weight='700'>● Magenta</text>" +
    "<text x='345' y='407' fill='#ef4444' font-size='10' font-weight='700'>● Red</text>" +
    "<text x='400' y='407' fill='#38bdf8' font-size='10' font-weight='700'>--- Your Route</text>" +
    "</svg>";

  return "<div style='margin-top:18px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px'>" +
    "<div style='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px'>" +
    "<div><h3 style='margin:0'>🚇 DMRC Route & Network Map</h3><small style='color:var(--mute)'>" + routeSummary + " · Est. Fare: <b>" + fareText + "</b></small></div>" +
    "<a class='btn' href='https://delhimetrorail.com/network_map' target='_blank' rel='noopener' style='background:#f59e0b;color:#0f172a;text-decoration:none;font-size:13px'>🗺️ Official DMRC Map ↗</a></div>" +
    svgMap +
    "<div style='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;font-size:13px'>" +
    "<div style='background:var(--bg);padding:10px;border-radius:10px'><b>Board At:</b> " + fromPlace.m + "<br><small style='color:var(--mute)'>" + s1.line + "</small></div>" +
    "<div style='background:var(--bg);padding:10px;border-radius:10px'><b>Deboard At:</b> " + toPlace.m + "<br><small style='color:var(--mute)'>" + s2.line + "</small></div></div></div>";
}

function start(u, fresh) {
  user = u; sset("dg_session", u);
  notes = sget("ss_n_" + u.email) || [{ t: "Welcome to SafarSaathi — Your Journey, Planned Together! 🎉", ts: Date.now(), r: 0 }];
  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");
  if ($("shieldBtn")) $("shieldBtn").classList.remove("hidden");
  $("uname").textContent = u.name;
  $("dname").textContent = u.name;
  $("dmail").textContent = u.email;
  $("dav").textContent = u.name.slice(0, 2).toUpperCase();
  badge();
  buildNav();
  if (window.SafarGroup && SafarGroup.init) SafarGroup.init(authToken, u);
  if (window.SafarEmergency && SafarEmergency.init) SafarEmergency.init(u);
  if (window.SafarSaathiMatch && SafarSaathiMatch.init) SafarSaathiMatch.init(u);
  go("explore");
  $("thread").innerHTML = "";
  bot("Namaste " + u.name.split(" ")[0] + "! Main SafarSaathi AI hoon.\nAap mujhse Hinglish ya English mein kuch bhi pooch sakte hain (jaise '5000 me Delhi travelling', 'Jaipur best places') ya neeche se option chunein:", hello(), 150);
}

// Restore session on page refresh (token is per tab, so each tab keeps its own user)
(async function restore() {
  if (!authToken) return;
  try {
    var res = await fetch("/api/me", { headers: { Authorization: "Bearer " + authToken } });
    if (res.ok) {
      var data = await res.json();
      start(data.user, false);
    } else {
      tdel(); authToken = null;
    }
  } catch (e) {}
})();
/* ---------- Complete Flights Module (Search, Seat Map & Demo Booking) ---------- */
function renderFlightsModule() {
  var FL_CITIES = [
    { code: "BOM", name: "Mumbai", base: 4200, durMin: 135 },
    { code: "DEL", name: "Delhi", base: 4200, durMin: 135 },
    { code: "BLR", name: "Bengaluru", base: 5200, durMin: 165 },
    { code: "HYD", name: "Hyderabad", base: 4600, durMin: 135 },
    { code: "CCU", name: "Kolkata", base: 4800, durMin: 140 },
    { code: "MAA", name: "Chennai", base: 5600, durMin: 170 },
    { code: "JAI", name: "Jaipur", base: 2800, durMin: 65 },
    { code: "GOI", name: "Goa", base: 4900, durMin: 150 }
  ];

  var FL_LIST = [
    { id: "6e-204", code: "6E 204", airline: "IndiGo", badge: "6E", color: "#1d4ed8", aircraft: "Airbus A320", dep: "06:20", depMin: 380, mult: 1.00, bag: "15 kg check-in + 7 kg cabin", meals: "Buy on board", terminal: "T1 / T2" },
    { id: "ai-665", code: "AI 665", airline: "Air India", badge: "AI", color: "#b91c1c", aircraft: "Airbus A321neo", dep: "07:10", depMin: 430, mult: 1.12, bag: "25 kg check-in + 8 kg cabin", meals: "Complimentary hot meal", terminal: "T3" },
    { id: "qp-1321", code: "QP 1321", airline: "Akasa Air", badge: "QP", color: "#ea580c", aircraft: "Boeing 737 MAX", dep: "12:15", depMin: 735, mult: 1.06, bag: "15 kg check-in + 7 kg cabin", meals: "Cafe Akasa menu", terminal: "T2" },
    { id: "sg-8194", code: "SG 8194", airline: "SpiceJet", badge: "SG", color: "#dc2626", aircraft: "Boeing 737-800", dep: "16:40", depMin: 1000, mult: 0.95, bag: "15 kg check-in + 7 kg cabin", meals: "Paid snacks", terminal: "T1D" },
    { id: "uk-945", code: "UK 945", airline: "Vistara (Air India)", badge: "UK", color: "#6d28d9", aircraft: "Airbus A320neo", dep: "19:55", depMin: 1195, mult: 1.24, bag: "20 kg check-in + 7 kg cabin", meals: "Complimentary meal", terminal: "T3" }
  ];

  var CABIN_MULT = { "Economy": 1.0, "Premium Economy": 1.38, "Business": 2.25 };
  var UNAVAIL = { "1B": 1, "2C": 1, "2D": 1, "3E": 1, "4A": 1, "5D": 1, "6B": 1, "6F": 1, "7C": 1 };
  var seatStore = {};
  var openDet = {};

  function addTime(startMin, addMin) {
    var total = (startMin + addMin) % 1440;
    return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
  }

  function toast(msg) {
    var old = $("ssFlToast"); if (old) old.remove();
    var t = document.createElement("div"); t.id = "ssFlToast";
    t.style.cssText = "position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:12px 20px;border-radius:12px;font-size:13.5px;font-weight:600;box-shadow:0 14px 34px rgba(15,23,42,.35);z-index:120";
    t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3500);
  }

  function openSeats(fl, pax, redraw) {
    var m = $("cmpModal"); if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px";
    var cur = (seatStore[fl.id] || []).slice(0, pax);

    function drawModal() {
      var rows = [1, 2, 3, 4, 5, 6, 7, 8];
      var grid = rows.map(function (r) {
        var mk = function (col) {
          var id = r + col, bad = !!UNAVAIL[id], sel = cur.indexOf(id) > -1;
          return "<button type='button' data-s='" + id + "' " + (bad ? "disabled" : "") +
            " style='width:38px;height:34px;border-radius:8px;border:1.5px solid " + (sel ? "#0369a1" : "#cbd5e1") +
            ";background:" + (bad ? "#e2e8f0" : sel ? "#0284c7" : "#fff") + ";color:" + (bad ? "#94a3b8" : sel ? "#fff" : "#0f172a") +
            ";font-size:11.5px;font-weight:700;cursor:" + (bad ? "not-allowed" : "pointer") + "'>" + id + "</button>";
        };
        return "<div style='display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:6px'>" +
          ["A", "B", "C"].map(mk).join("") + "<span style='width:22px;text-align:center;font-size:10px;color:#94a3b8'>" + r + "</span>" + ["D", "E", "F"].map(mk).join("") + "</div>";
      }).join("");

      m.innerHTML =
        "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:460px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.4)'>" +
        "<div style='display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px'>" +
        "<div><span style='font-size:11px;font-weight:800;color:#0284c7'>SEAT PREFERENCE</span><h3 style='margin:2px 0'>Choose up to " + pax + " sample seat(s)</h3>" +
        "<small style='color:var(--mute)'>" + fl.airline + " · " + fl.code + " (" + fl.aircraft + ")</small></div>" +
        "<button id='stCloseX' style='background:none;border:0;font-size:20px;color:var(--mute);cursor:pointer'>✕</button></div>" +
        "<div style='display:flex;gap:14px;font-size:12px;margin:10px 0 14px;color:var(--mute)'><span>⬜ Available</span><span>🟦 Selected</span><span>⬛ Unavailable</span></div>" +
        "<div style='background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:14px 10px;text-align:center'>" +
        "<div style='font-size:10.5px;font-weight:800;letter-spacing:.08em;color:var(--mute);margin-bottom:10px'>▲ FRONT OF AIRCRAFT</div>" + grid + "</div>" +
        "<div style='margin:12px 0;font-size:13px;font-weight:600'>" + (cur.length ? "Selected: <span style='color:#0284c7'>" + cur.join(", ") + "</span>" : "No seats selected yet.") + "</div>" +
        "<button class='btn full' id='stSaveBtn' style='background:#0284c7;color:#fff'>Save seat preferences to trip</button></div>";

      $("stCloseX").onclick = function () { m.classList.add("hidden"); };
      m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };
      [].forEach.call(m.querySelectorAll("button[data-s]"), function (b) {
        b.onclick = function () {
          var sid = b.dataset.s, idx = cur.indexOf(sid);
          if (idx > -1) cur.splice(idx, 1);
          else { if (cur.length >= pax) cur.shift(); cur.push(sid); }
          drawModal();
        };
      });
      $("stSaveBtn").onclick = function () {
        seatStore[fl.id] = cur.slice();
        m.classList.add("hidden");
        toast(cur.length ? ("Saved seats (" + cur.join(", ") + ") for " + fl.airline) : "Seat preference updated.");
        redraw();
      };
    }
    drawModal();
  }

  function openDemoBook(fl, st) {
    var m = $("cmpModal"); if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px";
    var seats = seatStore[fl.id] || [];
    var uName = (user && user.name) ? escH(user.name) : "";
    var uMail = (user && user.email) ? escH(user.email) : "";

    m.innerHTML =
      "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:500px;max-height:90vh;overflow-y:auto;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.4)'>" +
      "<div style='display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px'>" +
      "<div><span style='font-size:11px;font-weight:800;color:#0284c7'>SAFARSAATHI DEMO BOOKING</span><h3 style='margin:2px 0'>" + fl.airline + " · " + fl.code + "</h3>" +
      "<small style='color:var(--mute)'>Review sample flight details and confirm demo booking.</small></div>" +
      "<button id='bkX' style='background:none;border:0;font-size:20px;color:var(--mute);cursor:pointer'>✕</button></div>" +
      "<div style='background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:14px;font-size:13px;margin-bottom:14px'>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Departure</span><b>" + st.date + " · " + fl.dep + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Arrival</span><b>" + fl.arr + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Duration</span><b>" + fl.durText + " · Non-stop</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Travellers</span><b>" + st.pax + " · " + st.cabin + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Seat preference</span><b>" + (seats.length ? seats.join(", ") : "Any available") + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--line)'><span style='font-weight:700'>Estimated total</span><b style='font-size:20px;color:#0284c7'>" + inr(fl.total) + "</b></div></div>" +
      "<label>Full name</label><input type='text' id='bkN' value='" + uName + "' placeholder='Traveller full name'>" +
      "<label>Email address</label><input type='email' id='bkE' value='" + uMail + "' placeholder='you@example.com'>" +
      "<label>Mobile number</label><input type='text' id='bkP' placeholder='+91 98XXXXXXXX'>" +
      "<div class='err' id='bkEr'></div>" +
      "<button class='btn full' id='bkGo' style='background:#0284c7;color:#fff;margin-top:12px'>Confirm demo booking →</button></div>";

    $("bkX").onclick = function () { m.classList.add("hidden"); };
    m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };
    $("bkGo").onclick = function () {
      var nm = $("bkN").value.trim(), em = $("bkE").value.trim();
      if (!nm) { $("bkEr").textContent = "Please enter lead traveller name."; return; }
      var ref = "SS-DEMO-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      bookings.unshift({ ref: ref, title: st.from.name + " → " + st.to.name + " · " + st.date, tier: "Flight · " + fl.airline + " · " + fl.code, t: st.pax + " Traveller(s) · " + st.cabin, p: fl.total, ts: Date.now() });
      notify("Demo flight confirmed: " + fl.airline + " " + fl.code + " (" + ref + ")");
      confetti();
      m.innerHTML =
        "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:460px;padding:24px;text-align:center'>" +
        "<div style='width:50px;height:50px;border-radius:999px;background:rgba(5,150,105,.15);color:#059669;font-size:24px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px'>✓</div>" +
        "<h3 style='margin:4px 0 8px'>Your demo booking is confirmed!</h3>" +
        "<div style='display:inline-block;background:var(--bg);border:1px dashed var(--line);padding:6px 14px;border-radius:10px;font-family:monospace;font-weight:700;margin-bottom:14px'>" + ref + "</div>" +
        "<div style='background:var(--bg);border-radius:12px;padding:12px;font-size:13px;text-align:left;margin-bottom:14px'>" +
        "<div><b>Flight:</b> " + fl.airline + " · " + fl.code + "</div>" +
        "<div><b>Total:</b> " + inr(fl.total) + "</div>" +
        "<div><b>Contact:</b> " + escH(nm) + (em ? " · " + escH(em) : "") + "</div></div>" +
        "<div style='display:flex;gap:10px'><button class='btn' id='bkCont' style='flex:1;background:var(--bot);color:var(--ink)'>Continue browsing</button>" +
        "<button class='btn' id='bkTrips' style='flex:1.2;background:#0284c7;color:#fff'>View My Trips</button></div></div>";
      $("bkCont").onclick = function () { m.classList.add("hidden"); };
      $("bkTrips").onclick = function () { m.classList.add("hidden"); go("history"); };
    };
  }

  var p = $("panel"), today = new Date().toISOString().slice(0, 10);
  p.className = ""; p.style.maxWidth = "1160px"; p.style.margin = "0 auto";
  var cityOpts = function (sel) {
    return FL_CITIES.map(function (c) { return "<option value='" + c.code + "'" + (c.code === sel ? " selected" : "") + ">" + c.name + " (" + c.code + ")</option>"; }).join("");
  };

  p.innerHTML =
    "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;box-shadow:0 6px 20px rgba(15,23,42,.05);margin-bottom:20px'>" +
    "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;align-items:center'>" +
    "<select id='flFrom'>" + cityOpts("BOM") + "</select>" +
    "<button type='button' id='flSwap' style='background:var(--bg);border:1px solid var(--line);border-radius:10px;height:40px;cursor:pointer;font-weight:700;color:var(--ink)'>⇄ Swap</button>" +
    "<select id='flTo'>" + cityOpts("DEL") + "</select>" +
    "<input type='date' id='flDate' min='" + today + "' value='" + today + "'>" +
    "<select id='flPax'><option value='1'>1 Traveller</option><option value='2' selected>2 Travellers</option><option value='3'>3 Travellers</option><option value='4'>4 Travellers</option><option value='5'>5 Travellers</option><option value='6'>6 Travellers</option></select>" +
    "<select id='flCabin'><option>Economy</option><option>Premium Economy</option><option>Business</option></select>" +
    "<button class='btn' id='flSearchBtn' style='background:#0284c7;color:#fff;height:40px'>Search flights</button>" +
    "</div></div>" +
    "<div style='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px'>" +
    "<div><div style='display:flex;align-items:center;gap:10px'><h2 style='margin:0;font-size:21px'>Available options</h2>" +
    "<span style='background:rgba(2,132,199,.12);color:#0284c7;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px'>5 options</span></div>" +
    "<small style='color:var(--mute)'>Example schedules for the selected route. Availability is not live.</small></div>" +
    "<select id='flSort' style='max-width:190px'><option value='price'>Lowest price</option><option value='dep'>Earliest departure</option><option value='dur'>Shortest duration</option></select></div>" +
    "<div id='flCardsList' style='display:flex;flex-direction:column;gap:14px'></div>";

  function drawCards() {
    var fromC = FL_CITIES.find(function (c) { return c.code === $("flFrom").value; }) || FL_CITIES[0];
    var toC = FL_CITIES.find(function (c) { return c.code === $("flTo").value; }) || FL_CITIES[1];
    var dtVal = $("flDate").value || today;
    var pax = Number($("flPax").value) || 1;
    var cabin = $("flCabin").value;
    var sort = $("flSort").value;
    var st = { from: fromC, to: toC, date: dtVal, pax: pax, cabin: cabin };

    var list = FL_LIST.map(function (f) {
      var distF = (fromC.code === "JAI" || toC.code === "JAI") ? 0.68 : 1.0;
      var perPax = Math.round(Math.max(fromC.base, toC.base) * distF * f.mult * (CABIN_MULT[cabin] || 1));
      var durMin = (fromC.code === "JAI" || toC.code === "JAI") ? 65 : Math.max(fromC.durMin, toC.durMin);
      return Object.assign({}, f, {
        perPax: perPax,
        total: perPax * pax,
        durMin: durMin,
        durText: Math.floor(durMin / 60) + "h " + String(durMin % 60).padStart(2, "0") + "m",
        arr: addTime(f.depMin, durMin)
      });
    });

    if (sort === "price") list.sort(function (a, b) { return a.perPax - b.perPax; });
    else if (sort === "dep") list.sort(function (a, b) { return a.depMin - b.depMin; });
    else list.sort(function (a, b) { return a.durMin - b.durMin; });

    var box = $("flCardsList");
    box.innerHTML = list.map(function (f) {
      var seats = seatStore[f.id] || [], isOpen = !!openDet[f.id];
      return "<div style='background:var(--card);border:1.5px solid " + (seats.length ? "#0284c7" : "var(--line)") + ";border-radius:16px;padding:18px 20px;box-shadow:0 4px 16px rgba(15,23,42,.04)'>" +
        "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;align-items:center'>" +
        "<div style='display:flex;align-items:center;gap:12px'>" +
        "<div style='width:42px;height:42px;border-radius:11px;background:" + f.color + "18;color:" + f.color + ";font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center'>" + f.badge + "</div>" +
        "<div><div><b style='font-size:15.5px'>" + f.airline + "</b> <span style='background:rgba(245,158,11,.15);color:#b45309;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px'>Sample schedule</span></div>" +
        "<small style='color:var(--mute)'>" + f.code + " · " + f.aircraft + "</small></div></div>" +
        "<div style='display:flex;align-items:center;justify-content:center;gap:14px;text-align:center'>" +
        "<div><b style='font-size:20px'>" + f.dep + "</b><small style='display:block;color:var(--mute)'>" + fromC.code + " · T2</small></div>" +
        "<div><small style='color:var(--mute)'>" + f.durText + "</small><div style='height:2px;width:70px;background:#0284c7;margin:4px auto'></div><small style='color:#059669;font-weight:700'>Non-stop</small></div>" +
        "<div><b style='font-size:20px'>" + f.arr + "</b><small style='display:block;color:var(--mute)'>" + toC.code + " · " + f.terminal + "</small></div></div>" +
        "<div style='text-align:right'><div style='font-size:22px;font-weight:800'>" + inr(f.perPax) + "</div>" +
        "<small style='display:block;color:var(--mute)'>per passenger · one way</small>" +
        "<div style='font-size:12px;font-weight:700;color:#0284c7;margin-top:2px'>" + inr(f.total) + " for " + pax + " traveller(s)</div></div>" +
        "<div style='display:flex;flex-direction:column;gap:6px'>" +
        "<button class='btn sm' data-det='" + f.id + "' style='background:var(--bg);color:var(--ink);border:1px solid var(--line)'>" + (isOpen ? "Hide details" : "View details") + "</button>" +
        "<button class='btn sm' data-seat='" + f.id + "' style='background:#0284c7;color:#fff'>" + (seats.length ? "Seats: " + seats.join(", ") : "Seat preference") + "</button>" +
        "<button class='btn sm' data-add='" + f.id + "' style='background:var(--bg);color:var(--ink);border:1px solid var(--line)'>Add to trip</button>" +
        "<button class='btn sm' data-bk='" + f.id + "' style='background:#0f172a;color:#fff'>Book demo flight</button></div></div>" +
        "<div style='margin-top:12px;padding-top:10px;border-top:1px solid var(--line);display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute)'>" +
        "<span>🧳 " + f.bag + "</span><span>💺 " + cabin + "</span><span>🗺️ 48 sample seats shown</span>" +
        (seats.length ? "<span style='color:#0284c7;font-weight:700'>✓ Preferred seats: " + seats.join(", ") + "</span>" : "") + "</div>" +
        (isOpen ? "<div style='margin-top:10px;background:var(--bg);border-radius:12px;padding:12px;font-size:12.5px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px'>" +
          "<div><b>In-flight Meals:</b> " + f.meals + "</div><div><b>Cancellation (Est.):</b> ₹3,000 fee up to 24h before departure</div><div><b>Terminals:</b> " + fromC.code + " T2 → " + toC.code + " " + f.terminal + "</div></div>" : "") +
        "</div>";
    }).join("");

    [].forEach.call(box.querySelectorAll("button[data-det]"), function (b) { b.onclick = function () { openDet[b.dataset.det] = !openDet[b.dataset.det]; drawCards(); }; });
    [].forEach.call(box.querySelectorAll("button[data-seat]"), function (b) { b.onclick = function () { var fl = list.find(function (x) { return x.id === b.dataset.seat; }); if (fl) openSeats(fl, pax, drawCards); }; });
    [].forEach.call(box.querySelectorAll("button[data-add]"), function (b) {
      b.onclick = function () {
        var fl = list.find(function (x) { return x.id === b.dataset.add; });
        var ref = "SS" + Math.random().toString(36).slice(2, 8).toUpperCase();
        bookings.unshift({ ref: ref, title: fromC.name + " → " + toC.name + " · " + dtVal, tier: fl.airline + " · " + fl.code, t: pax + " Traveller(s) · " + cabin, p: fl.total, ts: Date.now() });
        notify("Flight added: " + fl.airline + " " + fl.code);
        toast("Flight added to your trip plan and budget.");
      };
    });
    [].forEach.call(box.querySelectorAll("button[data-bk]"), function (b) { b.onclick = function () { var fl = list.find(function (x) { return x.id === b.dataset.bk; }); if (fl) openDemoBook(fl, st); }; });
  }

  $("flSwap").onclick = function () { var a = $("flFrom").value; $("flFrom").value = $("flTo").value; $("flTo").value = a; drawCards(); };
  $("flSearchBtn").onclick = drawCards;
  $("flFrom").onchange = drawCards;
  $("flTo").onchange = drawCards;
  $("flPax").onchange = drawCards;
  $("flCabin").onchange = drawCards;
  $("flSort").onchange = drawCards;
  drawCards();
}
/* ==================== 1. UNIQUE SAFARSAATHI HOTELS: STAY-VIBE & DIGITAL KEYCARD STUDIO ==================== */
function renderHotelsModule() {
  var AREAS = [
    { name: "Connaught Place", gate: "Rajiv Chowk Gate 6 · 3 min walk", mult: 1.15 },
    { name: "Hauz Khas Village", gate: "Hauz Khas Gate 1 · 5 min walk", mult: 1.05 },
    { name: "Saket District", gate: "Malviya Nagar Gate 2 · 6 min walk", mult: 1.00 },
    { name: "Aerocity Hub", gate: "Delhi Aerocity · 4 min walk", mult: 1.35 },
    { name: "Karol Bagh Central", gate: "Karol Bagh Gate 3 · 2 min walk", mult: 0.85 },
    { name: "Majnu Ka Tilla", gate: "Vidhan Sabha · 6 min e-rickshaw", mult: 0.82 }
  ];

  var STAYS = [
    {
      id: "st-urban",
      name: "SafarNest Metro Loft",
      vibe: "Metro-Connected",
      tag: "Best Transit Access",
      accent: "#0284c7",
      rating: "4.6",
      base: 2350,
      partner: "MakeMyTrip",
      url: "https://www.makemytrip.com/hotels/",
      img: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=700&q=80",
      highlights: ["Soundproof AC", "Fiber Wi-Fi", "24×7 Self Check-in"]
    },
    {
      id: "st-social",
      name: "nomadYard Social & Suites",
      vibe: "Budget Backpacker",
      tag: "Solo & Group Favourite",
      accent: "#059669",
      rating: "4.5",
      base: 1550,
      partner: "Goibibo",
      url: "https://www.goibibo.com/hotels/",
      img: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=700&q=80",
      highlights: ["Rooftop Bonfire", "Co-work Lounge", "Lockers"]
    },
    {
      id: "st-courtyard",
      name: "The Haveli Courtyard Boutique",
      vibe: "Couple / Boutique",
      tag: "Heritage Aesthetics",
      accent: "#d97706",
      rating: "4.8",
      base: 3900,
      partner: "Booking.com",
      url: "https://www.booking.com/",
      img: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=700&q=80",
      highlights: ["Terrace Garden", "Artisan Cafe", "Balcony View"]
    },
    {
      id: "st-royal",
      name: "Aurelia Sky-Deck Suites",
      vibe: "Group Suite",
      tag: "5★ Luxury & Pool",
      accent: "#7c3aed",
      rating: "4.9",
      base: 7400,
      partner: "Agoda",
      url: "https://www.agoda.com/",
      img: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=700&q=80",
      highlights: ["Infinity Pool", "Spa Access", "Late Checkout"]
    }
  ];

  var selectedId = STAYS[0].id;
  var activeVibe = "All";
  var customMap = {}; // { [id]: { tier: 'std'|'dlx'|'ste', bf: bool, cab: bool } }
  var bookedPass = null;

  function getCustom(id) {
    return customMap[id] || { tier: "std", bf: false, cab: false };
  }

  var p = $("panel"), today = new Date().toISOString().slice(0, 10);
  p.className = ""; p.style.maxWidth = "1200px"; p.style.margin = "0 auto";

  p.innerHTML =
    /* Top Search & Vibe Ribbon */
    "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:0 8px 24px rgba(15,23,42,.05);margin-bottom:18px'>" +
    "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;margin-bottom:14px'>" +
    "<div><label style='margin-top:0'>Neighbourhood</label><select id='shArea'>" + AREAS.map(function (a, i) { return "<option value='" + i + "'>" + a.name + "</option>"; }).join("") + "</select></div>" +
    "<div><label style='margin-top:0'>Check-in</label><input type='date' id='shDate' min='" + today + "' value='" + today + "'></div>" +
    "<div><label style='margin-top:0'>Nights</label><select id='shNights'><option value='1'>1 Night</option><option value='2' selected>2 Nights</option><option value='3'>3 Nights</option><option value='4'>4 Nights</option></select></div>" +
    "<div><label style='margin-top:0'>Travellers</label><select id='shGuests'><option value='1'>1 Guest</option><option value='2' selected>2 Guests</option><option value='3'>3 Guests</option><option value='4'>4 Guests</option><option value='6'>6 Guests</option></select></div>" +
    "<div><label style='margin-top:0'>Sort By</label><select id='shSort'><option value='low'>Lowest Price</option><option value='top'>Top Rated</option></select></div>" +
    "</div>" +
    "<div id='shVibeBar' style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
    "<span style='font-size:12px;font-weight:700;color:var(--mute);margin-right:4px'>STAY VIBE:</span>" +
    ["All", "Metro-Connected", "Budget Backpacker", "Couple / Boutique", "Group Suite"].map(function (v) {
      return "<button type='button' class='chip' data-vibe='" + v + "'>" + v + "</button>";
    }).join("") +
    "</div></div>" +

    /* Asymmetric Split Workspace: Left 64% Stay Cards | Right 36% Live Digital Stay Keycard */
    "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start'>" +
    "<div id='shListCol' style='grid-column:span 2;display:flex;flex-direction:column;gap:14px'></div>" +
    "<div id='shPassCol' style='position:sticky;top:76px'></div>" +
    "</div>";

  function renderAll() {
    var area = AREAS[Number($("shArea").value) || 0];
    var dateVal = $("shDate").value || today;
    var nights = Number($("shNights").value) || 1;
    var guests = Number($("shGuests").value) || 2;
    var rooms = Math.ceil(guests / 2);
    var sort = $("shSort").value;

    // Highlight active vibe pill
    [].forEach.call(document.querySelectorAll("#shVibeBar button"), function (b) {
      var on = b.dataset.vibe === activeVibe;
      b.style.background = on ? "#0f172a" : "var(--bot)";
      b.style.color = on ? "#ffffff" : "var(--ink)";
    });

    var computed = STAYS.filter(function (s) {
      return activeVibe === "All" || s.vibe === activeVibe;
    }).map(function (s) {
      var c = getCustom(s.id);
      var tierExtra = c.tier === "dlx" ? 650 : c.tier === "ste" ? 1450 : 0;
      var mealExtra = (c.bf ? 400 : 0) + (c.cab ? 350 : 0);
      var nightRate = Math.round(s.base * area.mult + tierExtra + mealExtra);
      var total = nightRate * nights * rooms;
      var perPerson = Math.round(total / guests);
      return Object.assign({}, s, { custom: c, nightRate: nightRate, total: total, perPerson: perPerson });
    });

    if (sort === "low") computed.sort(function (a, b) { return a.nightRate - b.nightRate; });
    else computed.sort(function (a, b) { return Number(b.rating) - Number(a.rating); });

    if (!computed.some(function (x) { return x.id === selectedId; }) && computed.length) {
      selectedId = computed[0].id;
    }

    /* Render Left Stay Cards */
    var listEl = $("shListCol");
    listEl.innerHTML = computed.map(function (s) {
      var isSel = s.id === selectedId;
      var c = s.custom;
      return "<div data-card='" + s.id + "' style='background:var(--card);border:2px solid " + (isSel ? s.accent : "var(--line)") + ";border-radius:18px;overflow:hidden;box-shadow:0 6px 20px rgba(15,23,42,.05);cursor:pointer;transition:border-color .15s'>" +
        "<div style='display:grid;grid-template-columns:210px 1fr;gap:0'>" +
        "<div style='position:relative;min-height:175px;background:#1e293b'>" +
        "<img src='" + s.img + "' alt='" + s.name + "' style='width:100%;height:100%;object-fit:cover;display:block'>" +
        "<span style='position:absolute;top:10px;left:10px;background:rgba(15,23,42,.82);color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px'>★ " + s.rating + "</span>" +
        "</div>" +
        "<div style='padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between'>" +
        "<div>" +
        "<div style='display:flex;justify-content:space-between;align-items:flex-start;gap:8px'>" +
        "<div><span style='font-size:11px;font-weight:800;color:" + s.accent + ";text-transform:uppercase'>" + s.tag + "</span>" +
        "<h3 style='margin:2px 0;font-size:17.5px'>" + s.name + "</h3>" +
        "<small style='color:var(--mute)'>🚇 " + area.gate + "</small></div>" +
        "<div style='text-align:right'><div style='font-size:21px;font-weight:800'>" + inr(s.nightRate) + "<small style='font-size:11.5px;font-weight:500;color:var(--mute)'>/night</small></div>" +
        "<span style='display:inline-block;background:rgba(5,150,105,.12);color:#059669;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px'>" + inr(s.perPerson) + " / person</span></div>" +
        "</div>" +

        /* Inline Room & Add-on Pills (Zero Popups!) */
        "<div style='display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 8px'>" +
        "<button type='button' class='chip' data-rt='" + s.id + ":std' style='font-size:11.5px;" + (c.tier === "std" ? "background:#0f172a;color:#fff" : "") + "'>Standard Room</button>" +
        "<button type='button' class='chip' data-rt='" + s.id + ":dlx' style='font-size:11.5px;" + (c.tier === "dlx" ? "background:#0f172a;color:#fff" : "") + "'>Deluxe View (+₹650)</button>" +
        "<button type='button' class='chip' data-rt='" + s.id + ":ste' style='font-size:11.5px;" + (c.tier === "ste" ? "background:#0f172a;color:#fff" : "") + "'>Suite (+₹1,450)</button>" +
        "<button type='button' class='chip' data-ex='" + s.id + ":bf' style='font-size:11.5px;" + (c.bf ? "background:#0284c7;color:#fff" : "") + "'>+ Breakfast</button>" +
        "<button type='button' class='chip' data-ex='" + s.id + ":cab' style='font-size:11.5px;" + (c.cab ? "background:#0284c7;color:#fff" : "") + "'>+ Station Pickup</button>" +
        "</div></div>" +

        "<div style='display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--line);font-size:12px;color:var(--mute)'>" +
        "<span>" + s.highlights.join(" · ") + "</span>" +
        "<b style='color:" + s.accent + "'>" + (isSel ? "Selected in Stay Pass →" : "Select to preview →") + "</b>" +
        "</div></div></div></div>";
    }).join("");

    /* Render Right Sticky SafarSaathi Digital Stay Pass */
    var activeStay = computed.find(function (x) { return x.id === selectedId; }) || computed[0];
    var passEl = $("shPassCol");
    if (!activeStay) { passEl.innerHTML = ""; return; }

    var tierName = activeStay.custom.tier === "dlx" ? "Deluxe Metro-View" : activeStay.custom.tier === "ste" ? "Executive Suite" : "Standard AC Room";
    var addons = [];
    if (activeStay.custom.bf) addons.push("Breakfast Buffet");
    if (activeStay.custom.cab) addons.push("Station Cab Pickup");

    passEl.innerHTML =
      "<div style='background:var(--card);border:1.5px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:0 16px 38px rgba(15,23,42,.1)'>" +
      "<div style='background:linear-gradient(135deg,#0f172a," + activeStay.accent + ");color:#fff;padding:18px'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;letter-spacing:.06em;opacity:.85'>" +
      "<span>SAFARSAATHI STAY KEYCARD</span><span>" + rooms + " ROOM · " + nights + " NIGHT</span></div>" +
      "<h3 style='margin:6px 0 2px;font-size:19px'>" + activeStay.name + "</h3>" +
      "<small style='opacity:.88'>📍 " + area.name + " (" + area.gate + ")</small></div>" +

      "<div style='padding:18px;font-size:13.5px'>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:8px'><span style='color:var(--mute)'>Check-in Date</span><b>" + dateVal + " (1:00 PM)</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:8px'><span style='color:var(--mute)'>Room Config</span><b>" + tierName + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:8px'><span style='color:var(--mute)'>Included Extras</span><b>" + (addons.length ? addons.join(", ") : "Standard Wi-Fi") + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed var(--line)'><span style='color:var(--mute)'>Group Split (" + guests + " Guests)</span><b style='color:#059669'>" + inr(activeStay.perPerson) + " / person</b></div>" +

      "<div style='display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px'>" +
      "<span style='font-weight:700'>Total Stay Estimate</span>" +
      "<span style='font-size:24px;font-weight:800;color:" + activeStay.accent + "'>" + inr(activeStay.total) + "</span></div>" +

      (bookedPass && bookedPass.id === activeStay.id
        ? "<div style='background:rgba(5,150,105,.12);border:1.5px solid #059669;border-radius:12px;padding:12px;text-align:center;margin-bottom:10px'>" +
          "<b style='color:#059669;display:block'>✓ Digital Stay Pass Issued!</b>" +
          "<span style='font-family:monospace;font-size:13px;font-weight:700'>" + bookedPass.ref + "</span></div>"
        : "<button class='btn full' id='issueStayPassBtn' style='background:#0f172a;color:#fff;margin-top:0;margin-bottom:8px'>🎟️ Generate Stay Pass & Save</button>") +

      "<a class='btn full' href='" + activeStay.url + "' target='_blank' rel='noopener' style='background:" + activeStay.accent + ";color:#fff;text-decoration:none;text-align:center;display:block;margin-top:0'>Book on " + activeStay.partner + " ↗</a>" +
      "</div></div>";

    /* Event Bindings */
    [].forEach.call(listEl.querySelectorAll("div[data-card]"), function (card) {
      card.onclick = function (e) {
        if (e.target.tagName === "BUTTON") return;
        selectedId = card.dataset.card;
        bookedPass = null;
        renderAll();
      };
    });

    [].forEach.call(listEl.querySelectorAll("button[data-rt]"), function (btn) {
      btn.onclick = function () {
        var parts = btn.dataset.rt.split(":");
        selectedId = parts[0];
        var cur = Object.assign({}, getCustom(parts[0]));
        cur.tier = parts[1];
        customMap[parts[0]] = cur;
        bookedPass = null;
        renderAll();
      };
    });

    [].forEach.call(listEl.querySelectorAll("button[data-ex]"), function (btn) {
      btn.onclick = function () {
        var parts = btn.dataset.ex.split(":");
        selectedId = parts[0];
        var cur = Object.assign({}, getCustom(parts[0]));
        cur[parts[1]] = !cur[parts[1]];
        customMap[parts[0]] = cur;
        bookedPass = null;
        renderAll();
      };
    });

    var issueBtn = $("issueStayPassBtn");
    if (issueBtn) {
      issueBtn.onclick = function () {
        var ref = "SS-STAY-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        bookedPass = { id: activeStay.id, ref: ref };
        bookings.unshift({ ref: ref, title: area.name + " · " + dateVal + " (" + nights + "N)", tier: "Stay Pass · " + activeStay.name, t: tierName + " · " + guests + " Guest(s)", p: activeStay.total, ts: Date.now() });
        notify("Stay Pass generated: " + activeStay.name + " (" + ref + ")");
        confetti();
        renderAll();
      };
    }
  }

  [].forEach.call(document.querySelectorAll("#shVibeBar button"), function (b) {
    b.onclick = function () { activeVibe = b.dataset.vibe; renderAll(); };
  });
  ["shArea", "shDate", "shNights", "shGuests", "shSort"].forEach(function (id) {
    $(id).onchange = function () { bookedPass = null; renderAll(); };
  });

  renderAll();
}

/* ==================== 2. UNIQUE SAFARSAATHI CABS: SAFAR-METER & ROUTE RADAR CONSOLE ==================== */
function renderCabsModule() {
  var ALL_POINTS = ORIGINS.concat(PLACES);
  var RIDES = [
    { id: "rd-bike", app: "Rapido Bike", mode: "Solo Express Moto", icon: "🏍️", color: "#eab308", seats: 1, bags: "1 Backpack", base: 25, perKm: 7.2, speedFactor: 2.0, url: "https://www.rapido.bike/" },
    { id: "rd-auto", app: "Rapido / Ola Auto", mode: "Doorstep Open E-Auto", icon: "🛺", color: "#059669", seats: 3, bags: "2 Medium Bags", base: 35, perKm: 11.2, speedFactor: 2.6, url: "https://www.rapido.bike/" },
    { id: "rd-mini", app: "Ola Mini / Uber Go", mode: "Compact AC Hatchback", icon: "🚗", color: "#0284c7", seats: 4, bags: "2 Large Bags", base: 65, perKm: 13.8, speedFactor: 2.5, url: "https://www.olacabs.com/" },
    { id: "rd-sedan", app: "Uber Premier Sedan", mode: "Executive AC Sedan", icon: "🚘", color: "#7c3aed", seats: 4, bags: "3 Large Bags", base: 95, perKm: 16.8, speedFactor: 2.4, url: "https://m.uber.com/" }
  ];

  var trafficMode = "normal"; // normal | rush | night
  var selectedRideId = "rd-mini";
  var activeRidePass = null;

  var p = $("panel");
  p.className = ""; p.style.maxWidth = "1200px"; p.style.margin = "0 auto";

  var pointOpts = function (defIdx) {
    return ALL_POINTS.map(function (pt, idx) {
      return "<option value='" + idx + "'" + (idx === defIdx ? " selected" : "") + ">" + pt.n + "</option>";
    }).join("");
  };

  p.innerHTML =
    /* Top Route & Traffic Simulator Bar */
    "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:0 8px 24px rgba(15,23,42,.05);margin-bottom:18px'>" +
    "<div style='display:grid;grid-template-columns:1.2fr auto 1.2fr 0.8fr;gap:10px;align-items:end;margin-bottom:14px'>" +
    "<div><label style='margin-top:0'>Pickup Point</label><select id='scFrom'>" + pointOpts(0) + "</select></div>" +
    "<button type='button' id='scSwap' style='background:var(--bg);border:1px solid var(--line);border-radius:10px;height:40px;padding:0 12px;cursor:pointer;font-weight:700;color:var(--ink)'>⇄</button>" +
    "<div><label style='margin-top:0'>Drop Destination</label><select id='scTo'>" + pointOpts(4) + "</select></div>" +
    "<div><label style='margin-top:0'>Riders (Fare Split)</label><select id='scPax'><option value='1'>1 Rider</option><option value='2' selected>2 Riders</option><option value='3'>3 Riders</option><option value='4'>4 Riders</option></select></div>" +
    "</div>" +
    "<div id='scTrafficBar' style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
    "<span style='font-size:12px;font-weight:700;color:var(--mute);margin-right:4px'>TRAFFIC & SURGE SIMULATOR:</span>" +
    "<button type='button' class='chip' data-tf='normal'>🟢 Normal Traffic (1.0x)</button>" +
    "<button type='button' class='chip' data-tf='rush'>🟠 Peak Rush Hour (1.25x)</button>" +
    "<button type='button' class='chip' data-tf='night'>🌙 Late Night Safe-Ride (1.15x)</button>" +
    "</div></div>" +

    /* Split Workspace: Left Vehicle Selector | Right Route Corridor & Live Boarding OTP Pass */
    "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start'>" +
    "<div id='scVehiclesCol' style='grid-column:span 2;display:flex;flex-direction:column;gap:12px'></div>" +
    "<div id='scRadarCol' style='position:sticky;top:76px'></div>" +
    "</div>";

  function renderAll() {
    var fIdx = Number($("scFrom").value) || 0;
    var tIdx = Number($("scTo").value) || 4;
    if (fIdx === tIdx) tIdx = (fIdx + 1) % ALL_POINTS.length;
    var fromPt = ALL_POINTS[fIdx], toPt = ALL_POINTS[tIdx];
    var pax = Number($("scPax").value) || 1;
    var dist = Math.max(2.5, km(fromPt.c, toPt.c));

    var surgeMult = trafficMode === "rush" ? 1.25 : trafficMode === "night" ? 1.15 : 1.0;
    var timeMult = trafficMode === "rush" ? 1.35 : 1.0;

    [].forEach.call(document.querySelectorAll("#scTrafficBar button"), function (b) {
      var on = b.dataset.tf === trafficMode;
      b.style.background = on ? "#0f172a" : "var(--bot)";
      b.style.color = on ? "#ffffff" : "var(--ink)";
    });

    var options = RIDES.map(function (r) {
      var carsNeeded = Math.ceil(pax / r.seats);
      var fare = Math.round((r.base + dist * r.perKm) * surgeMult * carsNeeded);
      var eta = Math.round((dist * r.speedFactor + 5) * timeMult);
      var perHead = Math.round(fare / pax);
      return Object.assign({}, r, { fare: fare, eta: eta, perHead: perHead, carsNeeded: carsNeeded });
    });

    var vehCol = $("scVehiclesCol");
    vehCol.innerHTML = options.map(function (r) {
      var isSel = r.id === selectedRideId;
      return "<div data-ride='" + r.id + "' style='background:var(--card);border:2px solid " + (isSel ? r.color : "var(--line)") + ";border-radius:16px;padding:16px 18px;box-shadow:0 4px 16px rgba(15,23,42,.04);cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap'>" +
        "<div style='display:flex;align-items:center;gap:14px'>" +
        "<div style='width:48px;height:48px;border-radius:14px;background:" + r.color + "18;font-size:22px;display:flex;align-items:center;justify-content:center'>" + r.icon + "</div>" +
        "<div><div style='display:flex;align-items:center;gap:8px'><b style='font-size:16px'>" + r.app + "</b>" +
        (r.carsNeeded > 1 ? "<span style='background:rgba(245,158,11,.16);color:#b45309;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px'>" + r.carsNeeded + " vehicles needed</span>" : "") + "</div>" +
        "<small style='color:var(--mute);display:block'>" + r.mode + " · 👤 Up to " + r.seats + " · 🧳 " + r.bags + "</small>" +
        "<span style='font-size:12px;color:#059669;font-weight:700'>⏱️ ~" + r.eta + " min trip · Pickup in 3 mins</span></div></div>" +

        "<div style='text-align:right'>" +
        "<div style='font-size:22px;font-weight:800'>" + inr(r.fare) + "</div>" +
        "<span style='display:inline-block;background:rgba(2,132,199,.12);color:#0284c7;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:999px'>" + inr(r.perHead) + " / rider</span>" +
        "</div></div>";
    }).join("");

    var selRide = options.find(function (x) { return x.id === selectedRideId; }) || options[2];
    var metroAltCost = ((dist <= 12 ? 30 : 50) + 20) * pax;
    var metroSave = Math.max(0, selRide.fare - metroAltCost);

    var radarCol = $("scRadarCol");
    radarCol.innerHTML =
      "<div style='background:var(--card);border:1.5px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:0 16px 38px rgba(15,23,42,.1)'>" +
      "<div style='background:#0f172a;color:#fff;padding:18px'>" +
      "<span style='font-size:11px;font-weight:800;letter-spacing:.06em;color:#38bdf8'>SAFAR-METER ROUTE RADAR</span>" +
      "<h3 style='margin:4px 0 2px;font-size:17px'>" + fromPt.n + " → " + toPt.n + "</h3>" +
      "<small style='opacity:.82'>📏 " + dist.toFixed(1) + " km · ⏱️ " + selRide.eta + " mins · " + (trafficMode === "rush" ? "Heavy Traffic" : "Clear Corridor") + "</small></div>" +

      "<div style='padding:18px;font-size:13.5px'>" +
      /* Visual Step Corridor */
      "<div style='background:var(--bg);border-radius:12px;padding:12px;margin-bottom:12px;border-left:4px solid " + selRide.color + "'>" +
      "<div style='margin-bottom:6px'>🟢 <b>Pickup:</b> " + fromPt.n + " <small style='color:var(--mute)'>(Gate / Main Road)</small></div>" +
      "<div style='margin-bottom:6px;padding-left:14px;color:var(--mute);font-size:12px'>↓ Via Ring Road / Express Flyover (" + dist.toFixed(1) + " km)</div>" +
      "<div>🔴 <b>Drop:</b> " + toPt.n + "</div></div>" +

      /* Smart Metro Comparison Insight */
      "<div style='background:rgba(5,150,105,.1);border:1px solid rgba(5,150,105,.3);border-radius:12px;padding:10px 12px;margin-bottom:14px;font-size:12.5px'>" +
      "🚇 <b>Smart Commute Tip:</b> Taking Delhi Metro (" + fromPt.m + " → " + toPt.m + ") costs ~<b>" + inr(metroAltCost) + "</b>" +
      (metroSave > 20 ? " — saves <b>" + inr(metroSave) + "</b>!" : ".") + "</div>" +

      (activeRidePass && activeRidePass.id === selRide.id
        ? "<div style='background:var(--bg);border:1.5px solid #059669;border-radius:14px;padding:14px;text-align:center;margin-bottom:10px'>" +
          "<span style='font-size:11px;font-weight:800;color:#059669'>✓ DEMO RIDE DISPATCHED</span>" +
          "<div style='font-size:22px;font-weight:800;letter-spacing:4px;margin:4px 0'>PIN: " + activeRidePass.otp + "</div>" +
          "<small style='color:var(--mute)'>Cab: DL 1R T " + activeRidePass.plate + " · Ref " + activeRidePass.ref + "</small></div>"
        : "<button class='btn full' id='dispatchRideBtn' style='background:#0f172a;color:#fff;margin-top:0;margin-bottom:8px'>🚕 Book Demo Ride (" + inr(selRide.fare) + ")</button>") +

      "<a class='btn full' href='" + selRide.url + "' target='_blank' rel='noopener' style='background:" + selRide.color + ";color:#fff;text-decoration:none;text-align:center;display:block;margin-top:0'>Open in " + selRide.app + " ↗</a>" +
      "</div></div>";

    [].forEach.call(vehCol.querySelectorAll("div[data-ride]"), function (card) {
      card.onclick = function () {
        selectedRideId = card.dataset.ride;
        activeRidePass = null;
        renderAll();
      };
    });

    var dispBtn = $("dispatchRideBtn");
    if (dispBtn) {
      dispBtn.onclick = function () {
        var ref = "SS-CAB-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        var otp = Math.floor(1000 + Math.random() * 9000);
        var plate = Math.floor(1000 + Math.random() * 9000);
        activeRidePass = { id: selRide.id, ref: ref, otp: otp, plate: plate };
        bookings.unshift({ ref: ref, title: fromPt.n + " → " + toPt.n + " (" + dist.toFixed(1) + " km)", tier: "Cab · " + selRide.app, t: pax + " Rider(s) · PIN " + otp, p: selRide.fare, ts: Date.now() });
        notify("Demo cab booked: " + selRide.app + " · Boarding PIN " + otp);
        confetti();
        renderAll();
      };
    }
  }

  [].forEach.call(document.querySelectorAll("#scTrafficBar button"), function (b) {
    b.onclick = function () { trafficMode = b.dataset.tf; activeRidePass = null; renderAll(); };
  });
  $("scSwap").onclick = function () { var a = $("scFrom").value; $("scFrom").value = $("scTo").value; $("scTo").value = a; activeRidePass = null; renderAll(); };
  ["scFrom", "scTo", "scPax"].forEach(function (id) {
    $(id).onchange = function () { activeRidePass = null; renderAll(); };
  });

  renderAll();
}
/* ---------- Rich Structured Itinerary Card Renderer (Photos + Day 1-3 + Budget Table) ---------- */
window.renderRichPlanHTML = function (plan) {
  if (!plan) return "";
  var imgs = (plan.photos || []).map(function (u) {
    return "<img src='" + u + "' referrerpolicy='no-referrer' onerror='this.style.display=\"none\"' style='width:100%;height:130px;object-fit:cover;border-radius:10px;margin:6px 0'>";
  }).join("");

  var daysHtml = (plan.days || []).map(function (d) {
    return "<div style='margin:8px 0'><b style='color:#0284c7'>" + d.title + "</b><ul style='margin:4px 0 0 16px;padding:0'>" +
      d.items.map(function (it) { return "<li style='margin-bottom:3px'>" + it + "</li>"; }).join("") +
      "</ul></div>";
  }).join("");

  var rowsHtml = (plan.tableRows || []).map(function (r) {
    return "<tr><td style='padding:6px 8px;border-bottom:1px solid var(--line)'>" + r.label + "</td>" +
      "<td style='padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-weight:700'>₹" + r.amt.toLocaleString("en-IN") + "</td></tr>";
  }).join("");

  var tipsHtml = (plan.tips || []).map(function (t) {
    return "<li style='margin-bottom:3px'>" + t + "</li>";
  }).join("");

  return "<div style='font-size:13px;line-height:1.5'>" +
    "<h4 style='margin:0 0 6px;font-size:15.5px'>" + plan.heading + "</h4>" +
    "<p style='margin:0 0 8px;opacity:.92'>" + plan.intro + "</p>" +
    imgs +
    "<div style='margin-top:8px'><b>1. 3-day backpacking itinerary</b>" + daysHtml + "</div>" +
    "<div style='margin-top:10px'><b>2. ₹" + plan.total.toLocaleString("en-IN") + " budget breakdown</b>" +
    "<table style='width:100%;border-collapse:collapse;margin-top:6px;background:var(--bg);border-radius:8px;overflow:hidden;font-size:12.5px'>" +
    "<thead><tr style='background:rgba(2,132,199,.12)'><th style='text-align:left;padding:6px 8px'>Expense</th><th style='text-align:right;padding:6px 8px'>Budget</th></tr></thead>" +
    "<tbody>" + rowsHtml +
    "<tr style='background:rgba(5,150,105,.12)'><td style='padding:7px 8px;font-weight:800'>Total</td><td style='padding:7px 8px;text-align:right;font-weight:800;color:#059669'>₹" + plan.total.toLocaleString("en-IN") + "</td></tr>" +
    "</tbody></table></div>" +
    "<div style='margin-top:10px'><b>3. What I'd actually recommend</b><ul style='margin:4px 0 0 16px;padding:0'>" + tipsHtml + "</ul></div>" +
    "</div>";
};

/* ---------- Enhance Floating "Plan my trip" Bot: Minimize/Maximize + All-India Planner ---------- */
(function enhancePlanMyTripBot() {
  function attachControls() {
    var box = document.getElementById("chatBox") || document.querySelector(".chat-drawer, .bot-box");
    if (!box || box.dataset.enhanced) return;
    box.dataset.enhanced = "1";

    var hdr = box.querySelector(".ch-head, .chat-head, header, div:first-child");
    if (hdr) {
      hdr.style.display = "flex";
      hdr.style.alignItems = "center";
      hdr.style.justifyContent = "space-between";
      hdr.style.gap = "6px";

      var ctrlWrap = document.createElement("div");
      ctrlWrap.style.cssText = "display:inline-flex;align-items:center;gap:4px;margin-left:auto";

      var minBtn = document.createElement("button");
      minBtn.type = "button";
      minBtn.title = "Minimize";
      minBtn.textContent = "—";
      minBtn.style.cssText = "background:rgba(255,255,255,.16);color:inherit;border:0;border-radius:6px;width:26px;height:26px;cursor:pointer;font-weight:800";

      var maxBtn = document.createElement("button");
      maxBtn.type = "button";
      maxBtn.title = "Maximize / Restore";
      maxBtn.textContent = "⛶";
      maxBtn.style.cssText = "background:rgba(255,255,255,.16);color:inherit;border:0;border-radius:6px;width:26px;height:26px;cursor:pointer;font-size:13px";

      minBtn.onclick = function (e) {
        e.stopPropagation();
        box.classList.remove("ss-maximized");
        box.classList.toggle("ss-minimized");
      };
      maxBtn.onclick = function (e) {
        e.stopPropagation();
        box.classList.remove("ss-minimized");
        box.classList.toggle("ss-maximized");
      };

      ctrlWrap.appendChild(minBtn);
      ctrlWrap.appendChild(maxBtn);
      var closeBtn = hdr.querySelector("button:last-child");
      if (closeBtn) hdr.insertBefore(ctrlWrap, closeBtn);
      else hdr.appendChild(ctrlWrap);
    }

    var inp = box.querySelector("input[type='text'], textarea");
    var sendBtn = box.querySelector("button[type='submit'], #chSend, .send-btn");
    var msgsArea = box.querySelector("#chMsgs, .ch-msgs, .chat-msgs");

    if (inp && sendBtn && msgsArea) {
      var origClick = sendBtn.onclick;
      sendBtn.onclick = async function (e) {
        var val = inp.value.trim();
        if (!val) return;
        if (/\b(trip|plan|visit|itinerary|budget|under|meghalaya|shillong|kasol|spiti|goa|munnar|coorg|darjeeling|gangtok|leh|ladakh|andaman|kaziranga|puri|hampi|pondicherry|kutch|amritsar|srinagar|tawang|varanasi|udaipur|jodhpur|pushkar|ooty|lonavala|khajuraho|bodh\s*gaya|manali|rishikesh|jaipur|nainital|mussoorie|shimla|kerala|[1-9]\d{3,4})\b/i.test(val)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          inp.value = "";

          var uDiv = document.createElement("div");
          uDiv.className = "msg u";
          uDiv.textContent = val;
          msgsArea.appendChild(uDiv);

          var bDiv = document.createElement("div");
          bDiv.className = "msg b";
          bDiv.textContent = "Planning your Indian itinerary…";
          msgsArea.appendChild(bDiv);
          msgsArea.scrollTop = msgsArea.scrollHeight;

          try {
            var r = await fetch("/api/ai/plan", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt: val })
            });
            var d = await r.json();
            if (d.plan && window.renderRichPlanHTML) {
              bDiv.innerHTML = window.renderRichPlanHTML(d.plan);
            } else {
              bDiv.style.whiteSpace = "pre-line";
              bDiv.textContent = d.reply || "Could not generate plan right now.";
            }
          } catch (err) {
            bDiv.textContent = "Network error while planning trip.";
          }
          msgsArea.scrollTop = msgsArea.scrollHeight;
          return;
        }
        if (typeof origClick === "function") origClick.call(this, e);
      };
    }
  }

  setInterval(attachControls, 800);
})();