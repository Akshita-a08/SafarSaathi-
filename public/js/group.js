/* ---------- SafarSaathi Real-Time Group Chat + Strict @TripBot AI ---------- */
window.SafarGroup = (function () {
  var socket = null;
  var token = null;
  var me = null;
  var room = null;
  var msgs = [];

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function getToken() {
    if (token) return token;
    try {
      var raw = localStorage.getItem("ss_token");
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function init(authTok, currentUser) {
    token = authTok;
    me = currentUser;
    if (!socket && typeof io !== "undefined") {
      socket = io();
      socket.on("chat:new_message", function (m) {
        if (!room) return;
        if (msgs.some(function (x) { return x._id && x._id === m._id; })) return;
        msgs.push(m);
        appendMsg(m);
      });
      socket.on("room:presence", function (members) {
        if (!room) return;
        room.members = members;
        renderMembers();
      });
    }
  }

  function renderEntry() {
    var p = document.getElementById("panel");
    p.className = "";
    p.style.maxWidth = "960px";
    p.style.margin = "0 auto";

    if (room) {
      renderRoom();
      return;
    }

    p.innerHTML =
      "<div style='background:linear-gradient(135deg,#0f172a,#0369a1);color:#fff;padding:24px;border-radius:18px;margin-bottom:18px'>" +
      "<h2 style='margin:0 0 6px'>👥 Friends Group Chat + TripBot AI</h2>" +
      "<p style='margin:0;opacity:.9;font-size:14px'>Create a private room, invite friends from any device, and chat freely — TripBot stays silent unless you explicitly tag <b>@TripBot</b>!</p></div>" +

      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px'>" +
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px'>" +
      "<h3 style='margin-top:0'>Create a Group Room</h3>" +
      "<p class='hint'>Get a 6-character code & WhatsApp invite link.</p>" +
      "<label>Group Name</label><input type='text' id='grTitle' placeholder='e.g. Weekend Meghalaya Squad'>" +
      "<div class='err' id='grErr1'></div>" +
      "<button class='btn full' id='grCreateBtn' style='background:#0369a1;color:#fff'>Create Room</button></div>" +

      "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px'>" +
      "<h3 style='margin-top:0'>Join with Room Code</h3>" +
      "<p class='hint'>Enter the SS-XXXX code shared by your friend.</p>" +
      "<label>Room Code</label><input type='text' id='grCode' placeholder='e.g. SS-7K2P' style='text-transform:uppercase'>" +
      "<div class='err' id='grErr2'></div>" +
      "<button class='btn full' id='grJoinBtn' style='background:#0f172a;color:#fff'>Join Room</button></div>" +
      "</div>";

    document.getElementById("grCreateBtn").onclick = function () {
      var title = document.getElementById("grTitle").value.trim() || "Group Trip Discussion";
      createRoom(title);
    };
    document.getElementById("grJoinBtn").onclick = function () {
      var code = document.getElementById("grCode").value.trim().toUpperCase();
      if (!code) { document.getElementById("grErr2").textContent = "Enter a room code."; return; }
      joinRoom(code);
    };
  }

  async function createRoom(title) {
    var errEl = document.getElementById("grErr1");
    if (errEl) errEl.textContent = "";
    var activeTok = getToken();
    if (!activeTok) {
      if (errEl) errEl.textContent = "Not logged in — please click Log out (top right) and sign in again.";
      return;
    }
    try {
      var res = await fetch("/api/rooms/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + activeTok
        },
        body: JSON.stringify({ title: title })
      });
      var data = await res.json();
      if (!res.ok) {
        if (errEl) errEl.textContent = data.error || ("Server error (" + res.status + ")");
        return;
      }
      room = data.room;
      msgs = room.messages || [];
      connectSocketRoom();
      renderRoom();
    } catch (e) {
      console.error("Create room fetch error:", e);
      if (errEl) errEl.textContent = "Cannot reach server. Please check your connection.";
    }
  }

  async function joinRoom(code) {
    var errEl = document.getElementById("grErr2");
    if (errEl) errEl.textContent = "";
    var activeTok = getToken();
    if (!activeTok) {
      if (errEl) errEl.textContent = "Not logged in — please log out and sign in again.";
      return;
    }
    try {
      var res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + activeTok
        },
        body: JSON.stringify({ code: code })
      });
      var data = await res.json();
      if (!res.ok) {
        if (errEl) errEl.textContent = data.error || ("Server error (" + res.status + ")");
        return;
      }
      room = data.room;
      msgs = room.messages || [];
      connectSocketRoom();
      renderRoom();
    } catch (e) {
      console.error("Join room fetch error:", e);
      if (errEl) errEl.textContent = "Cannot reach server. Please check your connection.";
    }
  }

  function connectSocketRoom() {
    if (!socket && typeof io !== "undefined") init(getToken(), me);
    if (socket && room && me) {
      socket.emit("room:join_socket", { code: room.code, user: me });
    }
  }

  function renderMembers() {
    var el = document.getElementById("grMembers");
    if (!el || !room) return;
    el.innerHTML = (room.members || []).map(function (m) {
      return "<span style='display:inline-flex;align-items:center;gap:6px;background:var(--bg);border:1px solid var(--line);padding:4px 10px;border-radius:999px;font-size:12px'>" +
        "<span style='width:8px;height:8px;border-radius:999px;background:" + (m.online ? "#22c55e" : "#94a3b8") + "'></span>" +
        esc(m.name) + "</span>";
    }).join("") +
      "<span style='display:inline-flex;align-items:center;gap:6px;background:rgba(2,132,199,.14);color:#0284c7;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700'>🤖 @TripBot Ready</span>";
  }

  function appendMsg(m) {
    var box = document.getElementById("grThread");
    if (!box) return;
    var isMe = me && m.senderId === me.id;
    var isBot = m.type === "tripbot";
    var isSys = m.type === "system";

    var div = document.createElement("div");
    if (isSys) {
      div.style.cssText = "text-align:center;font-size:12px;color:var(--mute);margin:6px 0";
      div.textContent = m.text;
    } else {
      var hasRichPlan = isBot && m.plan && typeof window.renderRichPlanHTML === "function";
      div.style.cssText = (hasRichPlan ? "max-width:92%;" : "max-width:82%;white-space:pre-line;") +
        "padding:10px 14px;border-radius:14px;margin-bottom:8px;font-size:13.5px;line-height:1.45;" +
        (isMe
          ? "align-self:flex-end;background:#0369a1;color:#fff;border-bottom-right-radius:4px"
          : isBot
            ? "align-self:flex-start;background:rgba(2,132,199,.10);border:1.5px solid #0284c7;color:var(--ink);border-bottom-left-radius:4px"
            : "align-self:flex-start;background:var(--card);border:1px solid var(--line);color:var(--ink);border-bottom-left-radius:4px");

      if (hasRichPlan) {
        div.innerHTML = "<b style='display:block;font-size:11px;opacity:.8;margin-bottom:6px'>" + esc(m.senderName) + "</b>" + window.renderRichPlanHTML(m.plan);
      } else {
        div.innerHTML = "<b style='display:block;font-size:11px;opacity:.8;margin-bottom:3px'>" + esc(m.senderName) + "</b>" + esc(m.text);
      }
    }
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function renderRoom() {
    var p = document.getElementById("panel");
    p.className = "";
    p.style.maxWidth = "980px";
    p.style.margin = "0 auto";

    var shareUrl = location.origin;
    var waText = encodeURIComponent("Join my SafarSaathi trip group \"" + room.title + "\"! Open " + shareUrl + " and enter Room Code: " + room.code);

    p.innerHTML =
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 20px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px'>" +
      "<div><div style='display:flex;align-items:center;gap:10px'><h2 style='margin:0;font-size:19px'>👥 " + esc(room.title) + "</h2>" +
      "<span style='background:#0f172a;color:#38bdf8;font-family:monospace;font-weight:800;padding:4px 10px;border-radius:8px;font-size:13px'>" + esc(room.code) + "</span></div>" +
      "<div id='grMembers' style='display:flex;gap:6px;flex-wrap:wrap;margin-top:8px'></div></div>" +
      "<div style='display:flex;gap:8px'>" +
      "<a class='btn sm' href='https://wa.me/?text=" + waText + "' target='_blank' rel='noopener' style='background:#22c55e;color:#fff;text-decoration:none'>Share on WhatsApp</a>" +
      "<button class='btn sm' id='grLeaveBtn' style='background:var(--bot);color:var(--ink);border:1px solid var(--line)'>Leave Room</button></div></div>" +

      "<div style='background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px'>" +
      "<div id='grThread' style='height:420px;overflow-y:auto;display:flex;flex-direction:column;padding:6px;margin-bottom:12px;background:var(--bg);border-radius:12px'></div>" +
      "<div style='display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px'>" +
      "<button class='chip' data-q='@TripBot Meghalaya trip under 5000'>@TripBot Meghalaya under ₹5,000</button>" +
      "<button class='chip' data-q='@TripBot Rishikesh trip under 4000'>@TripBot Rishikesh under ₹4,000</button>" +
      "<button class='chip' data-q='@TripBot Manali trip under 5000'>@TripBot Manali under ₹5,000</button>" +
      "<button class='chip' data-q='@TripBot Goa trip under 5000'>@TripBot Goa under ₹5,000</button></div>" +
      "<div style='display:flex;gap:8px'>" +
      "<input type='text' id='grInput' placeholder='Chat with friends or tag @TripBot (e.g. @TripBot Meghalaya under 5000)…'>" +
      "<button class='btn' id='grSendBtn' style='background:#0369a1;color:#fff;padding:0 20px'>Send</button></div></div>";

    renderMembers();
    var box = document.getElementById("grThread");
    box.innerHTML = "";
    msgs.forEach(appendMsg);

    function sendMsg(txt) {
      var val = (txt !== undefined ? txt : document.getElementById("grInput").value).trim();
      if (!val || !socket) return;
      socket.emit("chat:message", { code: room.code, user: me, text: val });
      document.getElementById("grInput").value = "";
    }

    document.getElementById("grSendBtn").onclick = function () { sendMsg(); };
    document.getElementById("grInput").onkeydown = function (e) { if (e.key === "Enter") sendMsg(); };
    [].forEach.call(p.querySelectorAll("button[data-q]"), function (b) {
      b.onclick = function () { sendMsg(b.dataset.q); };
    });
    document.getElementById("grLeaveBtn").onclick = function () {
      room = null;
      msgs = [];
      renderEntry();
    };
  }

  async function startWithSaathis(roomTitle, saathiList) {
    if (typeof go === "function") go("groups");
    await createRoom(roomTitle);
    saathiList.forEach(function (s) {
      if (room && room.members && !room.members.some(function (m) { return m.name === s.name; })) {
        room.members.push({ userId: s.id, name: s.name, role: "saathi", online: true });
      }
    });
    renderRoom();
  }

  return { init: init, renderEntry: renderEntry, startWithSaathis: startWithSaathis };
})();