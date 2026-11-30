/* ---------- SafarSaathi: Complete Flights Module (Search, Seat Map & Demo Booking) ---------- */
window.SafarFlights = (function () {
  var CITIES = [
    { code: "BOM", name: "Mumbai", base: 4200, durMin: 135, durText: "2h 15m" },
    { code: "DEL", name: "Delhi", base: 4200, durMin: 135, durText: "2h 15m" },
    { code: "BLR", name: "Bengaluru", base: 5200, durMin: 165, durText: "2h 45m" },
    { code: "HYD", name: "Hyderabad", base: 4600, durMin: 135, durText: "2h 15m" },
    { code: "CCU", name: "Kolkata", base: 4800, durMin: 140, durText: "2h 20m" },
    { code: "MAA", name: "Chennai", base: 5600, durMin: 170, durText: "2h 50m" },
    { code: "JAI", name: "Jaipur", base: 2800, durMin: 65, durText: "1h 05m" },
    { code: "GOI", name: "Goa", base: 4900, durMin: 150, durText: "2h 30m" }
  ];

  var FLIGHTS_DB = [
    { id: "6e-204", code: "6E 204", airline: "IndiGo", badge: "6E", color: "#1d4ed8", aircraft: "Airbus A320", dep: "06:20", depMin: 380, mult: 1.00, bag: "15 kg check-in + 7 kg cabin", meals: "Buy on board", terminal: "T1 / T2" },
    { id: "ai-665", code: "AI 665", airline: "Air India", badge: "AI", color: "#b91c1c", aircraft: "Airbus A321neo", dep: "07:10", depMin: 430, mult: 1.12, bag: "25 kg check-in + 8 kg cabin", meals: "Complimentary hot meal", terminal: "T3" },
    { id: "qp-1321", code: "QP 1321", airline: "Akasa Air", badge: "QP", color: "#ea580c", aircraft: "Boeing 737 MAX", dep: "12:15", depMin: 735, mult: 1.06, bag: "15 kg check-in + 7 kg cabin", meals: "Cafe Akasa menu", terminal: "T2" },
    { id: "sg-8194", code: "SG 8194", airline: "SpiceJet", badge: "SG", color: "#dc2626", aircraft: "Boeing 737-800", dep: "16:40", depMin: 1000, mult: 0.95, bag: "15 kg check-in + 7 kg cabin", meals: "Paid snacks", terminal: "T1D" },
    { id: "uk-945", code: "UK 945", airline: "Vistara (Air India)", badge: "UK", color: "#6d28d9", aircraft: "Airbus A320neo", dep: "19:55", depMin: 1195, mult: 1.24, bag: "20 kg check-in + 7 kg cabin", meals: "Complimentary meal", terminal: "T3" }
  ];

  var CABIN_MULT = {
    "Economy": 1.0,
    "Premium Economy": 1.38,
    "Business": 2.25
  };

  var UNAVAILABLE_SEATS = { "1B": 1, "2C": 1, "2D": 1, "3E": 1, "4A": 1, "5D": 1, "6B": 1, "6F": 1, "7C": 1 };
  var selectedSeatsByFlight = {};
  var expandedDetails = {};

  function inr(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function addMinutesToTime(startMin, addMin) {
    var total = (startMin + addMin) % 1440;
    var hh = String(Math.floor(total / 60)).padStart(2, "0");
    var mm = String(total % 60).padStart(2, "0");
    return hh + ":" + mm;
  }

  function showToast(msg) {
    var old = document.getElementById("ssFlightToast");
    if (old) old.remove();
    var t = document.createElement("div");
    t.id = "ssFlightToast";
    t.style.cssText = "position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:12px 20px;border-radius:12px;font-size:13.5px;font-weight:600;box-shadow:0 14px 34px rgba(15,23,42,.35);z-index:120";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3500);
  }

  function getCity(code) {
    return CITIES.find(function (c) { return c.code === code; }) || CITIES[0];
  }

  function computeFlightRow(f, fromCity, toCity, pax, cabin) {
    var distFactor = (fromCity.code === "JAI" || toCity.code === "JAI") ? 0.68 : 1.0;
    var base = Math.max(fromCity.base, toCity.base) * distFactor;
    var perPax = Math.round(base * f.mult * (CABIN_MULT[cabin] || 1));
    var durMin = (fromCity.code === "JAI" || toCity.code === "JAI") ? 65 : Math.max(fromCity.durMin, toCity.durMin);
    var durH = Math.floor(durMin / 60);
    var durM = durMin % 60;
    var durText = durH + "h " + String(durM).padStart(2, "0") + "m";
    return Object.assign({}, f, {
      perPax: perPax,
      total: perPax * pax,
      durMin: durMin,
      durText: durText,
      arr: addMinutesToTime(f.depMin, durMin)
    });
  }

  /* ==================== SEAT PREFERENCE MODAL ==================== */
  function openSeatModal(flightObj, pax, onSaved) {
    var m = document.getElementById("cmpModal");
    if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px";

    var current = (selectedSeatsByFlight[flightObj.id] || []).slice(0, pax);

    function draw() {
      var rows = [1, 2, 3, 4, 5, 6, 7, 8];
      var leftCols = ["A", "B", "C"];
      var rightCols = ["D", "E", "F"];

      var seatGridHtml = rows.map(function (r) {
        var makeSeatBtn = function (col) {
          var seatId = r + col;
          var isUnavail = !!UNAVAILABLE_SEATS[seatId];
          var isSel = current.indexOf(seatId) > -1;
          var bg = isUnavail ? "#e2e8f0" : isSel ? "#0284c7" : "#ffffff";
          var color = isUnavail ? "#94a3b8" : isSel ? "#ffffff" : "#0f172a";
          var border = isSel ? "#0369a1" : "#cbd5e1";
          return "<button type='button' data-seat='" + seatId + "' " + (isUnavail ? "disabled" : "") +
            " style='width:38px;height:34px;border-radius:8px;border:1.5px solid " + border + ";background:" + bg + ";color:" + color +
            ";font-size:11.5px;font-weight:700;cursor:" + (isUnavail ? "not-allowed" : "pointer") + "'>" + seatId + "</button>";
        };
        return "<div style='display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:6px'>" +
          leftCols.map(makeSeatBtn).join("") +
          "<span style='width:22px;text-align:center;font-size:10px;color:#94a3b8'>" + r + "</span>" +
          rightCols.map(makeSeatBtn).join("") +
          "</div>";
      }).join("");

      m.innerHTML =
        "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:460px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.4)'>" +
        "<div style='display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px'>" +
        "<div><span style='font-size:11px;font-weight:800;color:#0284c7;letter-spacing:.05em'>SEAT PREFERENCE</span>" +
        "<h3 style='margin:2px 0'>Choose up to " + pax + " sample seat(s)</h3>" +
        "<small style='color:var(--mute)'>" + esc(flightObj.airline) + " · " + esc(flightObj.code) + " (" + esc(flightObj.aircraft) + ")</small></div>" +
        "<button id='seatCloseX' style='background:none;border:0;font-size:20px;color:var(--mute);cursor:pointer'>✕</button></div>" +

        "<div style='display:flex;gap:14px;font-size:12px;margin:10px 0 14px;color:var(--mute)'>" +
        "<span>⬜ Sample available</span><span>🟦 Selected</span><span>⬛ Unavailable</span></div>" +

        "<div style='background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:14px 10px;text-align:center'>" +
        "<div style='font-size:10.5px;font-weight:800;letter-spacing:.08em;color:var(--mute);margin-bottom:10px'>▲ FRONT OF AIRCRAFT</div>" +
        seatGridHtml +
        "</div>" +

        "<div style='margin:12px 0;font-size:13px;font-weight:600'>" +
        (current.length ? "Selected: <span style='color:#0284c7'>" + current.join(", ") + "</span>" : "<span style='color:var(--mute)'>No seats selected yet.</span>") +
        "</div>" +

        "<button class='btn full' id='saveSeatsBtn' style='background:#0284c7;color:#fff;margin-top:4px'>Save seat preferences to trip</button>" +
        "<div style='text-align:center;font-size:11px;color:var(--mute);margin-top:8px'>Prototype only — no airline seat is reserved and no ticket is issued.</div>" +
        "</div>";

      document.getElementById("seatCloseX").onclick = function () { m.classList.add("hidden"); };
      m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };

      [].forEach.call(m.querySelectorAll("button[data-seat]"), function (b) {
        b.onclick = function () {
          var sid = b.dataset.seat;
          var pos = current.indexOf(sid);
          if (pos > -1) {
            current.splice(pos, 1);
          } else {
            if (current.length >= pax) current.shift();
            current.push(sid);
          }
          draw();
        };
      });

      document.getElementById("saveSeatsBtn").onclick = function () {
        selectedSeatsByFlight[flightObj.id] = current.slice();
        m.classList.add("hidden");
        showToast(current.length ? ("Saved seat preference (" + current.join(", ") + ") for " + flightObj.airline) : "Seat preference updated.");
        if (onSaved) onSaved();
      };
    }

    draw();
  }

  /* ==================== DEMO FLIGHT BOOKING MODAL ==================== */
  function openBookingModal(flightObj, state) {
    var m = document.getElementById("cmpModal");
    if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px";

    var seats = selectedSeatsByFlight[flightObj.id] || [];
    var defaultName = (typeof user !== "undefined" && user && user.name) ? user.name : "";
    var defaultEmail = (typeof user !== "undefined" && user && user.email) ? user.email : "";

    m.innerHTML =
      "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:500px;max-height:90vh;overflow-y:auto;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.4)'>" +
      "<div style='display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px'>" +
      "<div><span style='font-size:11px;font-weight:800;color:#0284c7;letter-spacing:.05em'>SAFARSAATHI DEMO BOOKING</span>" +
      "<h3 style='margin:2px 0'>" + esc(flightObj.airline) + " · " + esc(flightObj.code) + "</h3>" +
      "<small style='color:var(--mute)'>Review sample flight details and add a lead traveller.</small></div>" +
      "<button id='bkCloseX' style='background:none;border:0;font-size:20px;color:var(--mute);cursor:pointer'>✕</button></div>" +

      "<div style='background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:14px;font-size:13px;margin-bottom:14px'>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Departure</span><b>" + esc(state.date) + " · " + flightObj.dep + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Arrival</span><b>" + flightObj.arr + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Duration</span><b>" + flightObj.durText + " · Non-stop</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Travellers</span><b>" + state.pax + " · " + esc(state.cabin) + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Seat preference</span><b>" + (seats.length ? seats.join(", ") : "Any available") + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;padding-bottom:8px;border-bottom:1px solid var(--line)'><span style='color:var(--mute)'>Fare per passenger</span><b>" + inr(flightObj.perPax) + "</b></div>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;padding-top:8px'><span style='font-weight:700'>Estimated total</span><b style='font-size:20px;color:#0284c7'>" + inr(flightObj.total) + "</b></div>" +
      "</div>" +

      "<h4 style='margin:0 0 8px;font-size:14px'>Lead traveller / contact details</h4>" +
      "<label>Full name</label><input type='text' id='bkName' value='" + esc(defaultName) + "' placeholder='Enter traveller full name'>" +
      "<label>Email address</label><input type='email' id='bkEmail' value='" + esc(defaultEmail) + "' placeholder='you@example.com'>" +
      "<label>Mobile number</label><input type='text' id='bkPhone' placeholder='+91 98XXXXXXXX'>" +
      "<div class='err' id='bkErr'></div>" +

      "<div style='background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);border-radius:10px;padding:9px 11px;font-size:11.5px;color:#b45309;margin-top:8px'>" +
      "Demo booking only: confirms a SafarSaathi reference. No real airline ticket or payment is processed.</div>" +

      "<button class='btn full' id='confirmDemoBkBtn' style='background:#0284c7;color:#fff;margin-top:12px'>Confirm demo booking →</button>" +
      "</div>";

    document.getElementById("bkCloseX").onclick = function () { m.classList.add("hidden"); };
    m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };

    document.getElementById("confirmDemoBkBtn").onclick = function () {
      var tName = document.getElementById("bkName").value.trim();
      var tEmail = document.getElementById("bkEmail").value.trim();
      if (!tName) { document.getElementById("bkErr").textContent = "Please enter lead traveller name."; return; }

      var ref = "SS-DEMO-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      var routeLabel = state.from.name + " (" + state.from.code + ") → " + state.to.name + " (" + state.to.code + ")";
      var summaryTitle = routeLabel + " · " + state.date + " · " + flightObj.dep;

      if (typeof bookings !== "undefined") {
        bookings.unshift({
          ref: ref,
          title: summaryTitle,
          tier: "Flight · " + flightObj.airline + " · " + flightObj.code,
          t: state.pax + " Traveller(s) · " + state.cabin + (seats.length ? " · Seats " + seats.join(", ") : ""),
          p: flightObj.total,
          ts: Date.now()
        });
      }
      if (typeof notify === "function") notify("Demo flight confirmed: " + flightObj.airline + " " + flightObj.code + " (" + ref + ")");
      if (typeof confetti === "function") confetti();

      // Confirmation Screen (matching video)
      m.innerHTML =
        "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:20px;width:100%;max-width:480px;padding:24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.4)'>" +
        "<div style='width:52px;height:52px;border-radius:999px;background:rgba(5,150,105,.15);color:#059669;font-size:26px;display:flex;align-items:center;justify-content:center;margin:0 auto 10px'>✓</div>" +
        "<span style='font-size:11px;font-weight:800;color:#059669;letter-spacing:.05em'>DEMO BOOKING SUCCESSFUL!</span>" +
        "<h3 style='margin:4px 0 8px;font-size:21px'>Your demo booking is confirmed!</h3>" +
        "<div style='display:inline-block;background:var(--bg);border:1px dashed var(--line);padding:6px 14px;border-radius:10px;font-family:monospace;font-size:13px;font-weight:700;margin-bottom:14px'>" + ref + "</div>" +

        "<div style='background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:14px;font-size:13px;text-align:left;margin-bottom:14px'>" +
        "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Service</span><b>Flight</b></div>" +
        "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Selection</span><b>" + esc(flightObj.airline) + " · " + esc(flightObj.code) + "</b></div>" +
        "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Estimated total</span><b>" + inr(flightObj.total) + "</b></div>" +
        "<div style='display:flex;justify-content:space-between;margin-bottom:6px'><span style='color:var(--mute)'>Contact</span><b>" + esc(tName) + (tEmail ? " · " + esc(tEmail) : "") + "</b></div>" +
        "<div style='display:flex;justify-content:space-between'><span style='color:var(--mute)'>Status</span><b style='color:#059669'>Demo confirmed</b></div>" +
        "</div>" +

        "<div style='display:flex;gap:10px'>" +
        "<button class='btn' id='contBrowseBtn' style='flex:1;background:var(--bot);color:var(--ink);border:1px solid var(--line)'>Continue browsing</button>" +
        "<button class='btn' id='viewTripsBtn' style='flex:1.2;background:#0284c7;color:#fff'>View My Trips</button>" +
        "</div></div>";

      document.getElementById("contBrowseBtn").onclick = function () { m.classList.add("hidden"); };
      document.getElementById("viewTripsBtn").onclick = function () {
        m.classList.add("hidden");
        if (typeof go === "function") go("history");
      };
    };
  }

  /* ==================== MAIN FLIGHTS VIEW RENDERER ==================== */
  function render() {
    var p = document.getElementById("panel");
    p.className = "";
    p.style.maxWidth = "1160px";
    p.style.margin = "0 auto";

    var today = new Date().toISOString().slice(0, 10);
    var state = {
      from: getCity("BOM"),
      to: getCity("DEL"),
      date: today,
      pax: 2,
      cabin: "Economy",
      sort: "price"
    };

    var cityOptions = function (selCode) {
      return CITIES.map(function (c) {
        return "<option value='" + c.code + "'" + (c.code === selCode ? " selected" : "") + ">" + c.name + " (" + c.code + ")</option>";
      }).join("");
    };

    p.innerHTML =
      /* Top Horizontal Flight Search Bar */
      "<div style='background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;box-shadow:0 6px 20px rgba(15,23,42,.05);margin-bottom:20px'>" +
      "<div style='display:grid;grid-template-columns:1.2fr auto 1.2fr 1fr 0.7fr 1.1fr auto;gap:10px;align-items:center'>" +
      "<select id='flFrom' aria-label='From city'>" + cityOptions("BOM") + "</select>" +
      "<button type='button' id='flSwap' title='Swap cities' style='background:var(--bg);border:1px solid var(--line);border-radius:10px;width:36px;height:38px;cursor:pointer;font-weight:700;color:var(--ink)'>⇄</button>" +
      "<select id='flTo' aria-label='To city'>" + cityOptions("DEL") + "</select>" +
      "<input type='date' id='flDate' min='" + today + "' value='" + today + "'>" +
      "<select id='flPax' aria-label='Passengers'><option value='1'>1</option><option value='2' selected>2</option><option value='3'>3</option><option value='4'>4</option><option value='5'>5</option><option value='6'>6</option></select>" +
      "<select id='flCabin' aria-label='Cabin class'><option>Economy</option><option>Premium Economy</option><option>Business</option></select>" +
      "<button class='btn' id='flSearchBtn' style='background:#0284c7;color:#fff;padding:11px 18px;white-space:nowrap'>Search flights</button>" +
      "</div></div>" +

      /* Available Options Header + Sort Filter */
      "<div style='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px'>" +
      "<div><div style='display:flex;align-items:center;gap:10px'><h2 style='margin:0;font-size:21px'>Available options</h2>" +
      "<span id='flCountBadge' style='background:rgba(2,132,199,.12);color:#0284c7;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px'>5 options</span></div>" +
      "<small style='color:var(--mute)'>Example schedules for the selected route. Availability is not live.</small></div>" +
      "<div><select id='flSort' style='min-width:170px'>" +
      "<option value='price'>Lowest price</option>" +
      "<option value='dep'>Earliest departure</option>" +
      "<option value='dur'>Shortest duration</option>" +
      "</select></div></div>" +

      /* Flight Cards Container */
      "<div id='flCardsList' style='display:flex;flex-direction:column;gap:14px'></div>";

    function renderCards() {
      state.from = getCity(document.getElementById("flFrom").value);
      state.to = getCity(document.getElementById("flTo").value);
      state.date = document.getElementById("flDate").value || today;
      state.pax = Number(document.getElementById("flPax").value) || 1;
      state.cabin = document.getElementById("flCabin").value;
      state.sort = document.getElementById("flSort").value;

      var list = FLIGHTS_DB.map(function (f) {
        return computeFlightRow(f, state.from, state.to, state.pax, state.cabin);
      });

      if (state.sort === "price") list.sort(function (a, b) { return a.perPax - b.perPax; });
      else if (state.sort === "dep") list.sort(function (a, b) { return a.depMin - b.depMin; });
      else if (state.sort === "dur") list.sort(function (a, b) { return a.durMin - b.durMin; });

      var box = document.getElementById("flCardsList");
      box.innerHTML = list.map(function (f) {
        var seats = selectedSeatsByFlight[f.id] || [];
        var isOpen = !!expandedDetails[f.id];

        return "<div style='background:var(--card);border:1.5px solid " + (seats.length ? "#0284c7" : "var(--line)") + ";border-radius:16px;padding:18px 20px;box-shadow:0 4px 16px rgba(15,23,42,.04)'>" +
          "<div style='display:grid;grid-template-columns:1.3fr 1.6fr 1.1fr auto;gap:16px;align-items:center'>" +

          /* Col 1: Airline Logo + Name + Sample tag */
          "<div style='display:flex;align-items:center;gap:12px'>" +
          "<div style='width:42px;height:42px;border-radius:11px;background:" + f.color + "18;color:" + f.color + ";font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;border:1px solid " + f.color + "33'>" + f.badge + "</div>" +
          "<div><div style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'><b style='font-size:15.5px'>" + esc(f.airline) + "</b>" +
          "<span style='background:rgba(245,158,11,.15);color:#b45309;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px'>Sample schedule</span></div>" +
          "<small style='color:var(--mute)'>" + esc(f.code) + " · " + esc(f.aircraft) + "</small></div></div>" +

          /* Col 2: Departure -> Duration -> Arrival */
          "<div style='display:flex;align-items:center;justify-content:center;gap:16px;text-align:center'>" +
          "<div><b style='font-size:20px'>" + f.dep + "</b><small style='display:block;color:var(--mute);font-size:11.5px'>" + state.from.code + " · T2</small></div>" +
          "<div style='min-width:95px'><small style='color:var(--mute);font-size:11.5px'>" + f.durText + "</small>" +
          "<div style='height:2px;background:var(--line);margin:4px 0;position:relative'><span style='position:absolute;top:-3px;left:50%;transform:translateX(-50%);width:8px;height:8px;border-radius:999px;background:#0284c7'></span></div>" +
          "<small style='color:#059669;font-weight:700;font-size:11px'>Non-stop</small></div>" +
          "<div><b style='font-size:20px'>" + f.arr + "</b><small style='display:block;color:var(--mute);font-size:11.5px'>" + state.to.code + " · " + f.terminal + "</small></div>" +
          "</div>" +

          /* Col 3: Price per passenger & Total */
          "<div style='text-align:right'>" +
          "<div style='font-size:22px;font-weight:800'>" + inr(f.perPax) + "</div>" +
          "<small style='display:block;color:var(--mute);font-size:11.5px'>per passenger · one way</small>" +
          "<div style='font-size:12px;font-weight:700;color:#0284c7;margin-top:2px'>" + inr(f.total) + " for " + state.pax + " traveller(s)</div>" +
          "</div>" +

          /* Col 4: Action Stack (View details, Seat preference, Add to trip, Book demo flight) */
          "<div style='display:flex;flex-direction:column;gap:6px;min-width:148px'>" +
          "<button class='btn sm' data-det='" + f.id + "' style='background:var(--bg);color:var(--ink);border:1px solid var(--line)'>" + (isOpen ? "Hide details" : "View details") + "</button>" +
          "<button class='btn sm' data-seat-open='" + f.id + "' style='background:#0284c7;color:#fff'>" + (seats.length ? "Seats: " + seats.join(", ") : "Seat preference") + "</button>" +
          "<button class='btn sm' data-add-trip='" + f.id + "' style='background:var(--bg);color:var(--ink);border:1px solid var(--line)'>Add to trip</button>" +
          "<button class='btn sm' data-demo-bk='" + f.id + "' style='background:#0f172a;color:#fff'>Book demo flight</button>" +
          "</div></div>" +

          /* Footer Strip inside Card */
          "<div style='margin-top:12px;padding-top:10px;border-top:1px solid var(--line);display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--mute)'>" +
          "<span>🧳 " + esc(f.bag) + "</span>" +
          "<span>💺 " + esc(state.cabin) + "</span>" +
          "<span>🗺️ 48 sample seats shown</span>" +
          "<span>ℹ️ Not live inventory</span>" +
          (seats.length ? "<span style='color:#0284c7;font-weight:700'>✓ Preferred seats: " + seats.join(", ") + "</span>" : "") +
          "</div>" +

          /* Expandable Details Drawer */
          (isOpen ? "<div style='margin-top:10px;background:var(--bg);border-radius:12px;padding:12px;font-size:12.5px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px'>" +
            "<div><b>In-flight Meals:</b> " + esc(f.meals) + "</div>" +
            "<div><b>Cancellation (Est.):</b> ₹3,000 fee up to 24h before departure</div>" +
            "<div><b>Terminal Info:</b> Departs " + state.from.code + " T2 · Arrives " + state.to.code + " " + f.terminal + "</div>" +
            "</div>" : "") +
          "</div>";
      }).join("");

      // Bind card actions
      [].forEach.call(box.querySelectorAll("button[data-det]"), function (b) {
        b.onclick = function () {
          expandedDetails[b.dataset.det] = !expandedDetails[b.dataset.det];
          renderCards();
        };
      });

      [].forEach.call(box.querySelectorAll("button[data-seat-open]"), function (b) {
        b.onclick = function () {
          var fl = list.find(function (x) { return x.id === b.dataset.seatOpen; });
          if (fl) openSeatModal(fl, state.pax, renderCards);
        };
      });

      [].forEach.call(box.querySelectorAll("button[data-add-trip]"), function (b) {
        b.onclick = function () {
          var fl = list.find(function (x) { return x.id === b.dataset.addTrip; });
          if (!fl) return;
          var ref = "SS" + Math.random().toString(36).slice(2, 8).toUpperCase();
          if (typeof bookings !== "undefined") {
            bookings.unshift({
              ref: ref,
              title: state.from.name + " → " + state.to.name + " · " + state.date,
              tier: fl.airline + " · " + fl.code,
              t: state.pax + " Traveller(s) · " + state.cabin,
              p: fl.total,
              ts: Date.now()
            });
          }
          if (typeof notify === "function") notify("Flight added to trip: " + fl.airline + " " + fl.code + " (" + inr(fl.total) + ")");
          showToast("Flight added to your trip plan and budget. Use Book flight to complete the class flow.");
        };
      });

      [].forEach.call(box.querySelectorAll("button[data-demo-bk]"), function (b) {
        b.onclick = function () {
          var fl = list.find(function (x) { return x.id === b.dataset.demoBk; });
          if (fl) openBookingModal(fl, state);
        };
      });
    }

    document.getElementById("flSwap").onclick = function () {
      var fEl = document.getElementById("flFrom");
      var tEl = document.getElementById("flTo");
      var tmp = fEl.value;
      fEl.value = tEl.value;
      tEl.value = tmp;
      renderCards();
    };

    document.getElementById("flSearchBtn").onclick = renderCards;
    document.getElementById("flFrom").onchange = renderCards;
    document.getElementById("flTo").onchange = renderCards;
    document.getElementById("flDate").onchange = renderCards;
    document.getElementById("flPax").onchange = renderCards;
    document.getElementById("flCabin").onchange = renderCards;
    document.getElementById("flSort").onchange = renderCards;

    renderCards();
  }

  return { render: render };
})();