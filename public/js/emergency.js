/* ---------- SafarSaathi Safety, Live GPS & Trusted Contacts SOS Engine ---------- */
window.SafarEmergency = (function () {
  var currentUser = null;
  var currentCoords = null;
  var mapsUrl = "";

  function storageKey() {
    return "ss_trusted_" + (currentUser && currentUser.email ? currentUser.email : "guest");
  }

  function getContacts() {
    try {
      return JSON.parse(localStorage.getItem(storageKey())) || [];
    } catch (e) {
      return [];
    }
  }

  function saveContacts(list) {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(list));
    } catch (e) {}
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function fetchGPS(statusEl) {
    if (!navigator.geolocation) {
      if (statusEl) statusEl.textContent = "GPS not supported on this browser.";
      return;
    }
    if (statusEl) statusEl.textContent = "📡 Fetching live GPS coordinates…";
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        currentCoords = {
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6)
        };
        mapsUrl = "https://maps.google.com/?q=" + currentCoords.lat + "," + currentCoords.lng;
        if (statusEl) {
          statusEl.innerHTML =
            "✅ <b>Live GPS Ready:</b> " + currentCoords.lat + ", " + currentCoords.lng +
            " · <a href='" + mapsUrl + "' target='_blank' rel='noopener' style='color:#0284c7;font-weight:600'>Open Map ↗</a>";
        }
      },
      function () {
        // Fallback to Delhi NCR default coordinates if permission denied on desktop
        currentCoords = { lat: "28.613900", lng: "77.209000" };
        mapsUrl = "https://maps.google.com/?q=28.613900,77.209000";
        if (statusEl) {
          statusEl.innerHTML =
            "⚠️ Location permission blocked — using fallback NCR pin: <a href='" + mapsUrl + "' target='_blank' rel='noopener' style='color:#0284c7;font-weight:600'>View Map ↗</a>";
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function buildSOSMessage(contactName) {
    var sender = currentUser ? currentUser.name : "SafarSaathi User";
    var locText = mapsUrl ? mapsUrl : "https://maps.google.com/?q=28.6139,77.2090";
    return "🚨 EMERGENCY SOS ALERT from " + sender + "!\n" +
      (contactName ? "Hi " + contactName + ", " : "") +
      "I need urgent help. Here is my live GPS location via SafarSaathi:\n📍 " + locText;
  }

  function renderContactsList() {
    var box = document.getElementById("sosContactsList");
    if (!box) return;
    var list = getContacts();
    if (!list.length) {
      box.innerHTML = "<p style='color:var(--mute);font-size:13px;margin:8px 0'>No trusted contacts added yet. Add a parent or friend below.</p>";
      return;
    }
    box.innerHTML = list.map(function (c, idx) {
      var cleanPhone = String(c.phone || "").replace(/[^\d]/g, "");
      if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
      var msg = encodeURIComponent(buildSOSMessage(c.name));
      var waHref = "https://wa.me/" + cleanPhone + "?text=" + msg;
      var smsHref = "sms:" + c.phone + "?body=" + msg;

      return "<div style='border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "<div><b>" + esc(c.name) + "</b><small style='display:block;color:var(--mute)'>📞 " + esc(c.phone) + "</small></div>" +
        "<div style='display:flex;gap:6px;align-items:center'>" +
        "<a class='btn sm' target='_blank' rel='noopener' href='" + waHref + "' style='background:#dc2626;color:#fff;text-decoration:none'>🚨 Send SOS</a>" +
        "<a class='btn sm' href='" + smsHref + "' style='background:#0f172a;color:#fff;text-decoration:none'>💬 SMS</a>" +
        "<button class='btn sm' data-del='" + idx + "' style='background:var(--bot);color:var(--ink)'>✕</button>" +
        "</div></div>";
    }).join("");

    [].forEach.call(box.querySelectorAll("button[data-del]"), function (btn) {
      btn.onclick = function () {
        var arr = getContacts();
        arr.splice(Number(btn.dataset.del), 1);
        saveContacts(arr);
        renderContactsList();
      };
    });
  }

  function openModal() {
    var m = document.getElementById("sosModal");
    if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:95;display:flex;align-items:center;justify-content:center;padding:16px";

    var helplines = [
      { label: "National Emergency", num: "112", icon: "🚨" },
      { label: "Police Control", num: "100", icon: "🚓" },
      { label: "Ambulance", num: "102", icon: "🚑" },
      { label: "Women Helpline", num: "1091", icon: "🛡️" },
      { label: "Tourist Helpline", num: "1363", icon: "🧭" },
      { label: "Railway Helpline", num: "139", icon: "🚆" }
    ];

    m.innerHTML =
      "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:560px;max-height:88vh;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,.45)'>" +
      "<div style='background:linear-gradient(135deg,#991b1b,#dc2626);color:#fff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center'>" +
      "<div><b style='font-size:17px'>🛡️ SafarSaathi Safety & SOS Center</b><small style='display:block;opacity:.9'>Emergency helplines, live GPS & trusted contacts</small></div>" +
      "<button id='closeSosX' style='background:none;border:0;color:#fff;font-size:20px;cursor:pointer'>✕</button></div>" +

      "<div style='padding:18px 20px'>" +

      /* 1. One-Tap Master SOS + Live GPS */
      "<div style='background:rgba(220,38,38,.08);border:1.5px solid rgba(220,38,38,.35);border-radius:14px;padding:14px;margin-bottom:16px'>" +
      "<div id='gpsStatus' style='font-size:13px;margin-bottom:10px'>📡 Checking GPS…</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      "<button class='btn' id='masterSosBtn' style='background:#dc2626;color:#fff;flex:1'>🚨 ONE-TAP SOS TO TRUSTED CONTACT</button>" +
      "<button class='btn' id='copyGpsBtn' style='background:#0f172a;color:#fff'>📋 Copy Location</button>" +
      "</div>" +
      "<div id='sosFeedback' style='font-size:12.5px;color:#059669;margin-top:8px;font-weight:600'></div></div>" +

      /* 2. Emergency Numbers Grid */
      "<h4 style='margin:0 0 8px'>📞 24×7 Emergency Numbers (Tap to Call)</h4>" +
      "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;margin-bottom:18px'>" +
      helplines.map(function (h) {
        return "<a href='tel:" + h.num + "' style='text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;justify-content:space-between;align-items:center;background:var(--bg)'>" +
          "<span style='font-size:12.5px;font-weight:600'>" + h.icon + " " + h.label + "</span>" +
          "<b style='color:#dc2626;font-size:14px'>" + h.num + "</b></a>";
      }).join("") + "</div>" +

      /* 3. Trusted Contacts Manager */
      "<h4 style='margin:0 0 8px'>👨‍👩‍👧 Trusted Contacts (Auto-Share Location on SOS)</h4>" +
      "<div style='display:grid;grid-template-columns:1fr 1fr auto;gap:8px;margin-bottom:12px'>" +
      "<input type='text' id='tcName' placeholder='Name (e.g. Mom / Brother)'>" +
      "<input type='text' id='tcPhone' placeholder='Phone (10 digits)'>" +
      "<button class='btn' id='tcAddBtn' style='background:#0369a1;color:#fff'>+ Add</button></div>" +
      "<div id='sosContactsList'></div>" +

      "</div></div>";

    document.getElementById("closeSosX").onclick = function () { m.classList.add("hidden"); };
    m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };

    fetchGPS(document.getElementById("gpsStatus"));
    renderContactsList();

    document.getElementById("tcAddBtn").onclick = function () {
      var name = document.getElementById("tcName").value.trim();
      var phone = document.getElementById("tcPhone").value.trim();
      if (!name || phone.length < 10) {
        document.getElementById("sosFeedback").style.color = "#dc2626";
        document.getElementById("sosFeedback").textContent = "Please enter valid name and 10-digit contact number.";
        return;
      }
      var list = getContacts();
      list.push({ name: name, phone: phone });
      saveContacts(list);
      document.getElementById("tcName").value = "";
      document.getElementById("tcPhone").value = "";
      document.getElementById("sosFeedback").style.color = "#059669";
      document.getElementById("sosFeedback").textContent = "✅ " + name + " added to Trusted Contacts!";
      renderContactsList();
    };

    document.getElementById("copyGpsBtn").onclick = function () {
      var text = buildSOSMessage("");
      navigator.clipboard.writeText(text);
      document.getElementById("sosFeedback").style.color = "#059669";
      document.getElementById("sosFeedback").textContent = "✅ Live SOS message & Google Maps link copied!";
    };

    document.getElementById("masterSosBtn").onclick = function () {
      var list = getContacts();
      var fb = document.getElementById("sosFeedback");
      if (!list.length) {
        fb.style.color = "#dc2626";
        fb.textContent = "⚠️ Add at least 1 Trusted Contact below first!";
        return;
      }
      var primary = list[0];
      var cleanPhone = String(primary.phone).replace(/[^\d]/g, "");
      if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
      var msg = encodeURIComponent(buildSOSMessage(primary.name));
      fb.style.color = "#dc2626";
      fb.textContent = "🚨 Sharing live GPS location with " + primary.name + " (" + primary.phone + ")…";
      window.open("https://wa.me/" + cleanPhone + "?text=" + msg, "_blank");
    };
  }

  function init(u) {
    currentUser = u;
    var btn = document.getElementById("shieldBtn");
    if (btn) {
      btn.classList.remove("hidden");
      btn.onclick = openModal;
    }
  }

  return { init: init, openModal: openModal };
})();