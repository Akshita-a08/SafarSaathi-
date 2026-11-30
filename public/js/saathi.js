/* ---------- SafarSaathi: Find My Saathi (Tinder-Style Travel Partner Matching) ---------- */
window.SafarSaathiMatch = (function () {
  var currentUser = null;
  var connectedIds = {};
  var passedIds = {};

  // Curated Traveller Pool (Enriched with real-time dynamic matching against user inputs)
  var TRAVELLERS = [
    {
      id: "st_1",
      name: "Aarav Mehta",
      age: 23,
      city: "Delhi NCR",
      avatar: "AM",
      color: "#0284c7",
      verified: true,
      destination: "Rishikesh",
      dates: "This Weekend (Fri – Sun)",
      budget: 5500,
      style: "Group Travel",
      interests: ["Adventure", "Nature", "Food"],
      note: "Looking for 2–3 chill people for Shivpuri rafting & Tapovan cafe hopping. Early riser!"
    },
    {
      id: "st_2",
      name: "Ananya Sharma",
      age: 22,
      city: "Gurugram",
      avatar: "AS",
      color: "#7c3aed",
      verified: true,
      destination: "Jaipur",
      dates: "Next Weekend (Sat – Mon)",
      budget: 7000,
      style: "Exploring",
      interests: ["Sightseeing", "Shopping", "Food"],
      note: "Photography & heritage fort lover! Want to split cab & boutique stay costs near Hawa Mahal."
    },
    {
      id: "st_3",
      name: "Kabir Verma",
      age: 24,
      city: "Noida",
      avatar: "KV",
      color: "#059669",
      verified: true,
      destination: "Manali",
      dates: "Next Week (4 Days)",
      budget: 9500,
      style: "Adventure",
      interests: ["Adventure", "Nature", "Sightseeing"],
      note: "Planning Solang Valley + Atal Tunnel + Old Manali cafes. Prefer overnight Volvo from Kashmere Gate."
    },
    {
      id: "st_4",
      name: "Diya Nair",
      age: 21,
      city: "South Delhi",
      avatar: "DN",
      color: "#db2777",
      verified: true,
      destination: "Delhi",
      dates: "This Sunday",
      budget: 2500,
      style: "Relaxed",
      interests: ["Food", "Sightseeing", "Shopping"],
      note: "Chandni Chowk street food walk + Humayun Tomb & Lodhi Art District photo walk!"
    },
    {
      id: "st_5",
      name: "Rohan Kapoor",
      age: 25,
      city: "Faridabad",
      avatar: "RK",
      color: "#d97706",
      verified: true,
      destination: "Goa",
      dates: "Month End (4 Days)",
      budget: 14000,
      style: "Group Travel",
      interests: ["Nature", "Food", "Relaxed"],
      note: "North Goa beaches + South Goa peaceful cafes. Renting scooters and splitting beach villa."
    },
    {
      id: "st_6",
      name: "Meera Joshi",
      age: 23,
      city: "Dwarka, Delhi",
      avatar: "MJ",
      color: "#0d9488",
      verified: true,
      destination: "Mussoorie",
      dates: "This Weekend",
      budget: 6500,
      style: "Relaxed",
      interests: ["Nature", "Food", "Sightseeing"],
      note: "Landour Bakehouse, Lal Tibba sunset & peaceful mountain walks. Vegetarian friendly!"
    }
  ];

  function storageKey() {
    return "ss_saathi_conn_" + (currentUser && currentUser.email ? currentUser.email : "guest");
  }

  function loadState() {
    try {
      connectedIds = JSON.parse(localStorage.getItem(storageKey())) || {};
    } catch (e) {
      connectedIds = {};
    }
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(connectedIds));
    } catch (e) {}
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function inr(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }

  function computeMatchScore(t, prefs) {
    var score = 52; // base compatibility
    if (prefs.destination && t.destination.toLowerCase().indexOf(prefs.destination.toLowerCase()) > -1) {
      score += 26;
    }
    var diff = Math.abs(t.budget - prefs.budget);
    if (diff <= 1500) score += 12;
    else if (diff <= 3500) score += 6;

    if (prefs.style && t.style.toLowerCase() === prefs.style.toLowerCase()) {
      score += 6;
    }
    if (prefs.interest) {
      var hit = t.interests.some(function (i) { return i.toLowerCase() === prefs.interest.toLowerCase(); });
      if (hit) score += 8;
    }
    return Math.min(99, score);
  }

  function init(u) {
    currentUser = u;
    loadState();
  }

  function render() {
    var p = document.getElementById("panel");
    p.className = "";
    p.style.maxWidth = "1160px";
    p.style.margin = "0 auto";

    var connectedList = TRAVELLERS.filter(function (t) { return connectedIds[t.id]; });

    p.innerHTML =
      /* 1. Header Banner + Connected Saathis Action Bar */
      "<div style='background:linear-gradient(135deg,#0f172a 0%,#0369a1 60%,#0d9488 100%);color:#fff;padding:24px;border-radius:20px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px'>" +
      "<div><span style='background:rgba(255,255,255,.18);padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700'>🤝 SMART TRAVEL PARTNER MATCHING</span>" +
      "<h2 style='margin:8px 0 4px;font-size:24px'>Find My Saathi</h2>" +
      "<p style='margin:0;opacity:.9;font-size:14px'>Match with verified travellers sharing your destination, budget, dates & travel vibe — then start a group trip chat!</p></div>" +
      "<div id='saathiGroupCta'></div></div>" +

      /* 2. Travel Preferences Filter Form */
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;margin-bottom:20px;box-shadow:0 8px 24px rgba(15,23,42,.05)'>" +
      "<h3 style='margin:0 0 12px;font-size:16.5px'>🎯 Your Travel Preferences</h3>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;align-items:end'>" +
      "<div><label>Destination</label><select id='smDest'>" +
      "<option value=''>All Destinations</option>" +
      "<option value='Rishikesh'>Rishikesh</option>" +
      "<option value='Jaipur'>Jaipur</option>" +
      "<option value='Manali'>Manali</option>" +
      "<option value='Delhi'>Delhi</option>" +
      "<option value='Mussoorie'>Mussoorie</option>" +
      "<option value='Goa'>Goa</option>" +
      "</select></div>" +
      "<div><label>Max Budget (₹)</label><input type='number' id='smBud' value='8000' min='1000' step='500'></div>" +
      "<div><label>Travel Dates</label><input type='text' id='smDates' placeholder='e.g. This Weekend'></div>" +
      "<div><label>Primary Interest</label><select id='smInt'>" +
      "<option value=''>Any Interest</option>" +
      "<option value='Adventure'>Adventure</option>" +
      "<option value='Sightseeing'>Sightseeing</option>" +
      "<option value='Food'>Food & Cafes</option>" +
      "<option value='Nature'>Nature & Hills</option>" +
      "<option value='Shopping'>Shopping</option>" +
      "</select></div>" +
      "<div><label>Travel Style</label><select id='smStyle'>" +
      "<option value=''>Any Style</option>" +
      "<option value='Group Travel'>Group Travel</option>" +
      "<option value='Exploring'>Exploring</option>" +
      "<option value='Relaxed'>Relaxed</option>" +
      "<option value='Adventure'>Adventure</option>" +
      "</select></div>" +
      "<div><button class='btn full' id='smSearchBtn' style='margin:0;background:#0369a1;color:#fff'>Find Matching Saathis</button></div>" +
      "</div>" +
      "<div style='margin-top:10px'><input type='text' id='smExtra' placeholder='Other preferences (e.g. Vegetarian, early riser, photography, budget split)…'></div>" +
      "</div>" +

      /* 3. Recommended Traveller Profile Cards Grid */
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:12px'>" +
      "<h3 style='margin:0;font-size:18px' id='smResultsTitle'>Recommended Travel Saathis</h3>" +
      "<button class='btn sm' id='smResetPass' style='background:var(--bot);color:var(--ink);border:1px solid var(--line)'>↺ Show Passed Profiles</button></div>" +
      "<div id='smCardsGrid' style='display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:16px'></div>";

    function updateGroupCta() {
      var cta = document.getElementById("saathiGroupCta");
      if (!cta) return;
      var conn = TRAVELLERS.filter(function (t) { return connectedIds[t.id]; });
      if (!conn.length) {
        cta.innerHTML = "<div style='background:rgba(255,255,255,.12);padding:10px 14px;border-radius:12px;font-size:13px'>Connect with travellers below to start a Trip Group Chat</div>";
        return;
      }
      cta.innerHTML =
        "<div style='background:rgba(255,255,255,.15);backdrop-filter:blur(8px);padding:12px 16px;border-radius:14px;text-align:right'>" +
        "<div style='font-size:12.5px;margin-bottom:6px'>✅ Connected with <b>" + conn.map(function (c) { return c.name.split(" ")[0]; }).join(", ") + "</b></div>" +
        "<button class='btn' id='launchSaathiChat' style='background:#f59e0b;color:#0f172a;font-weight:700'>💬 Start Group Chat Together →</button></div>";

      document.getElementById("launchSaathiChat").onclick = function () {
        var names = conn.map(function (c) { return c.name.split(" ")[0]; }).join(" & ");
        var dest = document.getElementById("smDest").value || conn[0].destination;
        if (window.SafarGroup && SafarGroup.startWithSaathis) {
          SafarGroup.startWithSaathis(dest + " Trip with " + names, conn);
        } else if (typeof go === "function") {
          go("groups");
        }
      };
    }

    function renderCards() {
      var prefs = {
        destination: document.getElementById("smDest").value,
        budget: Number(document.getElementById("smBud").value) || 8000,
        dates: document.getElementById("smDates").value.trim(),
        interest: document.getElementById("smInt").value,
        style: document.getElementById("smStyle").value
      };

      var visible = TRAVELLERS.filter(function (t) { return !passedIds[t.id]; })
        .map(function (t) {
          return Object.assign({}, t, { matchScore: computeMatchScore(t, prefs) });
        })
        .sort(function (a, b) { return b.matchScore - a.matchScore; });

      var grid = document.getElementById("smCardsGrid");
      if (!visible.length) {
        grid.innerHTML = "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px;grid-column:1/-1;text-align:center'>" +
          "<p>You've browsed all profiles! Click <b>Show Passed Profiles</b> above to view them again.</p></div>";
        return;
      }

      grid.innerHTML = visible.map(function (t) {
        var isConn = !!connectedIds[t.id];
        return "<div style='background:var(--card);border:1.5px solid " + (isConn ? "#059669" : "var(--line)") + ";border-radius:20px;padding:20px;box-shadow:0 10px 26px rgba(15,23,42,.06);display:flex;flex-direction:column;justify-content:space-between'>" +
          "<div>" +
          /* Card Top: Avatar + Name + Match % Badge */
          "<div style='display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px'>" +
          "<div style='display:flex;align-items:center;gap:12px'>" +
          "<div style='width:50px;height:50px;border-radius:16px;background:" + t.color + ";color:#fff;font-weight:800;font-size:17px;display:flex;align-items:center;justify-content:center;flex-shrink:0'>" + t.avatar + "</div>" +
          "<div><b style='font-size:16.5px'>" + esc(t.name) + ", " + t.age + (t.verified ? " ✔️" : "") + "</b>" +
          "<small style='display:block;color:var(--mute)'>📍 From " + esc(t.city) + "</small></div></div>" +
          "<span style='background:rgba(5,150,105,.14);color:#059669;font-weight:800;font-size:12px;padding:4px 10px;border-radius:999px'>" + t.matchScore + "% Match</span></div>" +

          /* Trip Details Pill Box */
          "<div style='background:var(--bg);border-radius:12px;padding:11px 12px;margin-bottom:12px;font-size:13px'>" +
          "<div style='display:flex;justify-content:space-between;margin-bottom:4px'><span>🧭 <b>Destination:</b> " + esc(t.destination) + "</span><span>💰 <b>" + inr(t.budget) + "</b></span></div>" +
          "<div style='display:flex;justify-content:space-between;color:var(--mute);font-size:12px'><span>🗓️ " + esc(t.dates) + "</span><span>🎒 " + esc(t.style) + "</span></div>" +
          "</div>" +

          /* Interests Tags */
          "<div style='display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px'>" +
          t.interests.map(function (tag) {
            return "<span style='font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px;background:rgba(2,132,199,.12);color:#0284c7'>#" + esc(tag) + "</span>";
          }).join("") + "</div>" +

          /* Bio / Notes */
          "<p style='font-size:13px;color:var(--ink);line-height:1.45;margin:0 0 16px'>\"" + esc(t.note) + "\"</p>" +
          "</div>" +

          /* Tinder-Style Pass / Connect Buttons */
          "<div style='display:flex;gap:10px'>" +
          "<button class='btn sm' data-pass='" + t.id + "' style='flex:0.8;background:var(--bot);color:var(--mute);border:1px solid var(--line)'>✕ Pass</button>" +
          "<button class='btn sm' data-conn='" + t.id + "' style='flex:1.5;background:" + (isConn ? "#059669" : "#0f172a") + ";color:#fff'>" +
          (isConn ? "✓ Connected · Chat Ready" : "🤝 Connect") + "</button>" +
          "</div></div>";
      }).join("");

      [].forEach.call(grid.querySelectorAll("button[data-pass]"), function (btn) {
        btn.onclick = function () {
          passedIds[btn.dataset.pass] = true;
          renderCards();
        };
      });

      [].forEach.call(grid.querySelectorAll("button[data-conn]"), function (btn) {
        btn.onclick = function () {
          var id = btn.dataset.conn;
          connectedIds[id] = !connectedIds[id];
          saveState();
          var person = TRAVELLERS.find(function (x) { return x.id === id; });
          if (connectedIds[id] && person && typeof notify === "function") {
            notify("🤝 Connected with " + person.name + " for " + person.destination + "!");
            if (typeof confetti === "function") confetti();
          }
          updateGroupCta();
          renderCards();
        };
      });
    }

    document.getElementById("smSearchBtn").onclick = renderCards;
    document.getElementById("smDest").onchange = renderCards;
    document.getElementById("smInt").onchange = renderCards;
    document.getElementById("smStyle").onchange = renderCards;
    document.getElementById("smResetPass").onclick = function () {
      passedIds = {};
      renderCards();
    };

    updateGroupCta();
    renderCards();
  }

  return { init: init, render: render };
})();