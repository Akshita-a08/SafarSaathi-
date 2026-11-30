/* ---------- SafarSaathi Multi-Platform Price Comparison Engine ---------- */
window.SafarCompare = (function () {
  function showModal(title, subtitle, bodyHtml) {
    var m = document.getElementById("cmpModal");
    if (!m) return;
    m.classList.remove("hidden");
    m.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:95;display:flex;align-items:center;justify-content:center;padding:16px";
    m.innerHTML =
      "<div style='background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;width:100%;max-width:680px;max-height:85vh;overflow-y:auto;box-shadow:0 20px 50px rgba(0,0,0,.4)'>" +
      "<div style='background:#1b1f3b;color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center'>" +
      "<div><b>" + title + "</b><small style='display:block;opacity:.8'>" + subtitle + "</small></div>" +
      "<button id='closeCmpX' style='background:none;border:0;color:#fff;font-size:18px;cursor:pointer'>✕</button></div>" +
      "<div style='padding:18px'>" + bodyHtml + "</div></div>";
    document.getElementById("closeCmpX").onclick = function () { m.classList.add("hidden"); };
    m.onclick = function (e) { if (e.target === m) m.classList.add("hidden"); };
  }

  function compareCabs(from, to, kmVal) {
    var d = Math.max(2, parseFloat(kmVal) || 12);
    var rows = [
      { app: "Rapido", type: "Bike Taxi", fare: Math.round(25 + d * 7), min: Math.round(d * 2.1 + 5), tag: "Fastest" },
      { app: "Rapido", type: "Auto", fare: Math.round(35 + d * 11), min: Math.round(d * 2.7 + 7), tag: "Budget Auto" },
      { app: "Ola", type: "Auto", fare: Math.round(40 + d * 12), min: Math.round(d * 2.8 + 8), tag: "" },
      { app: "Uber", type: "Auto", fare: Math.round(42 + d * 12.5), min: Math.round(d * 2.8 + 8), tag: "" },
      { app: "Ola", type: "Cab / Sedan", fare: Math.round(85 + d * 16), min: Math.round(d * 2.5 + 7), tag: "Recommended AC" },
      { app: "Uber", type: "Cab / Sedan", fare: Math.round(92 + d * 16.5), min: Math.round(d * 2.5 + 7), tag: "" }
    ];
    var minFare = Math.min.apply(null, rows.map(function (r) { return r.fare; }));
    var html = "<div style='background:rgba(242,169,0,.18);padding:8px 12px;border-radius:10px;font-size:12.5px;margin-bottom:12px'>⚠️ <b>Estimated Price / Simulated Data:</b> Live surge & traffic may alter final app fares.</div>" +
      "<table style='width:100%;border-collapse:collapse;font-size:13.5px'><thead><tr style='border-bottom:2px solid var(--line);text-align:left'><th>App</th><th>Vehicle</th><th>Est. Fare</th><th>Time</th><th>Vs Cheapest</th><th>Badge</th></tr></thead><tbody>" +
      rows.map(function (r) {
        var diff = r.fare - minFare;
        return "<tr style='border-bottom:1px solid var(--line)'><td style='padding:9px 4px'><b>" + r.app + "</b></td><td>" + r.type + "</td><td><b>₹" + r.fare + "</b></td><td>~" + r.min + " min</td><td>" + (diff === 0 ? "Cheapest" : "+₹" + diff) + "</td><td>" + (r.tag ? "<span style='background:#e3f6ec;color:#0d7a47;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700'>" + r.tag + "</span>" : "—") + "</td></tr>";
      }).join("") + "</tbody></table>";
    showModal("🚕 Cab Price Comparison (Uber vs Ola vs Rapido)", from + " → " + to + " (~" + d.toFixed(1) + " km)", html);
  }

  function compareFlights(fromCity, baseFare, pax) {
    var b = Number(baseFare) || 4500, p = Number(pax) || 1;
    var airlines = [
      { name: "SpiceJet", mult: 0.94, dur: "2h 20m", badge: "Cheapest" },
      { name: "Akasa Air", mult: 0.97, dur: "2h 10m", badge: "" },
      { name: "Air India Express", mult: 1.00, dur: "2h 15m", badge: "" },
      { name: "IndiGo", mult: 1.04, dur: "2h 05m", badge: "Fastest & Recommended" },
      { name: "Air India", mult: 1.25, dur: "2h 05m", badge: "Full Service + Meal" }
    ];
    var minP = Math.round(b * 0.94 * p);
    var html = "<div style='background:rgba(242,169,0,.18);padding:8px 12px;border-radius:10px;font-size:12.5px;margin-bottom:12px'>⚠️ <b>Estimated Price / Simulated Data:</b> Indicative airline estimates; verify live availability before booking.</div>" +
      "<table style='width:100%;border-collapse:collapse;font-size:13.5px'><thead><tr style='border-bottom:2px solid var(--line);text-align:left'><th>Airline</th><th>Duration</th><th>Est. Total (" + p + " pax)</th><th>Diff</th><th>Highlight</th></tr></thead><tbody>" +
      airlines.map(function (a) {
        var price = Math.round(b * a.mult * p);
        return "<tr style='border-bottom:1px solid var(--line)'><td style='padding:9px 4px'><b>" + a.name + "</b></td><td>" + a.dur + "</td><td><b>₹" + price.toLocaleString("en-IN") + "</b></td><td>" + (price === minP ? "Lowest" : "+₹" + (price - minP).toLocaleString("en-IN")) + "</td><td>" + (a.badge || "Standard") + "</td></tr>";
      }).join("") + "</tbody></table>";
    showModal("✈️ Airline Fare Comparison", fromCity + " → Delhi (DEL)", html);
  }

  function compareHotels(area, nights, guests) {
    var n = Number(nights) || 1, rooms = Math.ceil((Number(guests) || 2) / 2);
    var platforms = [
      { name: "SafarSaathi Direct Estimate", hotel: "Metro View Residency, " + area, perNight: 3200, badge: "Recommended" },
      { name: "Budget Aggregator Source", hotel: "City Comfort Inn, " + area, perNight: 2850, badge: "Cheapest" },
      { name: "Premium Stay Source", hotel: "The Grand Plaza, " + area, perNight: 5400, badge: "Breakfast + Pool" }
    ];
    var html = "<div style='background:rgba(242,169,0,.18);padding:8px 12px;border-radius:10px;font-size:12.5px;margin-bottom:12px'>⚠️ <b>Estimated Price / Simulated Data:</b> Simulated platform comparison; live ratings omitted until partner API is connected.</div>" +
      platforms.map(function (pl) {
        return "<div style='border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center'>" +
          "<div><b>" + pl.hotel + "</b><small style='display:block;color:var(--mute)'>Source: " + pl.name + " · " + pl.badge + "</small></div>" +
          "<div><b style='font-size:18px'>₹" + (pl.perNight * n * rooms).toLocaleString("en-IN") + "</b><small style='display:block'>for " + n + " night(s)</small></div></div>";
      }).join("");
    showModal("🏨 Hotel Platform Comparison", "Near " + area + " · " + n + " night(s), " + guests + " guest(s)", html);
  }

  return { compareCabs: compareCabs, compareFlights: compareFlights, compareHotels: compareHotels };
})();