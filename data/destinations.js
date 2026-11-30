const DESTINATIONS = [
  {
    name: "Agra",
    interests: ["Historical places", "Sightseeing", "Shopping"],
    travelTimeFromDelhi: "3.5 – 4 hrs (Yamuna Expressway / Gatimaan Express)",
    travelHours: 3.5,
    costs: {
      budget: { total: 3200, transport: 900, hotel: 1100, food: 700, local: 500 },
      mid: { total: 6800, transport: 1600, hotel: 3200, food: 1200, local: 800 },
      premium: { total: 15500, transport: 3500, hotel: 8500, food: 2300, local: 1200 }
    },
    idealDuration: { min: 1, max: 2 },
    bestMonths: [10, 11, 12, 1, 2, 3],
    monthlyCrowd: { 1:"High",2:"High",3:"Moderate",4:"Low",5:"Low",6:"Low",7:"Moderate",8:"Moderate",9:"Moderate",10:"High",11:"Very High",12:"Very High" },
    weatherComfort: "Pleasant Oct–Mar (12°C–26°C); very hot Apr–Jun (40°C+)",
    avoidTags: ["excessive heat", "crowds"],
    activities: ["Taj Mahal sunrise visit", "Agra Fort", "Mehtab Bagh sunset", "Sadar Bazaar petha & leather"],
    pros: ["Fastest highway & rail link from Delhi", "World-famous Mughal architecture", "Fits tight weekend budgets"],
    cons: ["Heavy weekend crowds at Taj Mahal", "Extreme summer heat"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Jaipur",
    interests: ["Historical places", "Sightseeing", "Shopping", "Relaxation"],
    travelTimeFromDelhi: "4.5 – 5 hrs (NH-48 / Delhi–Mumbai Expressway / Vande Bharat)",
    travelHours: 4.5,
    costs: {
      budget: { total: 4200, transport: 1100, hotel: 1400, food: 1000, local: 700 },
      mid: { total: 8900, transport: 2000, hotel: 4200, food: 1700, local: 1000 },
      premium: { total: 21000, transport: 4500, hotel: 12000, food: 3000, local: 1500 }
    },
    idealDuration: { min: 2, max: 3 },
    bestMonths: [10, 11, 12, 1, 2, 3],
    monthlyCrowd: { 1:"High",2:"High",3:"Moderate",4:"Low",5:"Low",6:"Low",7:"Moderate",8:"Moderate",9:"Moderate",10:"High",11:"Very High",12:"Very High" },
    weatherComfort: "Cool & sunny Oct–Mar; dry heat Apr–Jun",
    avoidTags: ["excessive heat"],
    activities: ["Amber Fort", "Hawa Mahal & City Palace", "Nahargarh sunset", "Johari & Bapu Bazaar"],
    pros: ["Rich forts, cafes & bazaars", "Great heritage stays", "Easy 2–3 day circuit"],
    cons: ["Hot afternoons outside winter", "Traffic in walled city"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Rishikesh",
    interests: ["Adventure", "Nature", "Relaxation", "Mountains"],
    travelTimeFromDelhi: "5 – 5.5 hrs (NH-334 via Haridwar)",
    travelHours: 5.2,
    costs: {
      budget: { total: 3800, transport: 1000, hotel: 1200, food: 900, local: 700 },
      mid: { total: 7800, transport: 1800, hotel: 3500, food: 1500, local: 1000 },
      premium: { total: 18500, transport: 4000, hotel: 10500, food: 2500, local: 1500 }
    },
    idealDuration: { min: 2, max: 3 },
    bestMonths: [2, 3, 4, 5, 9, 10, 11, 12],
    monthlyCrowd: { 1:"Moderate",2:"Moderate",3:"High",4:"High",5:"Very High",6:"High",7:"Low",8:"Low",9:"Moderate",10:"High",11:"High",12:"High" },
    weatherComfort: "Pleasant year-round except peak monsoon (Jul–Aug)",
    avoidTags: ["crowds"],
    activities: ["White-water river rafting", "Triveni Ghat Ganga Aarti", "Beatles Ashram", "Tapovan riverside cafes"],
    pros: ["Top adventure & yoga hub near Delhi", "Affordable hostels & riverside camps"],
    cons: ["Highway bottlenecks on long weekends", "Rafting closed in monsoon"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Haridwar",
    interests: ["Sightseeing", "Historical places", "Relaxation", "Nature"],
    travelTimeFromDelhi: "4.5 hrs (NH-334 / Shatabdi Express)",
    travelHours: 4.5,
    costs: {
      budget: { total: 3000, transport: 800, hotel: 1000, food: 700, local: 500 },
      mid: { total: 6200, transport: 1500, hotel: 2900, food: 1100, local: 700 },
      premium: { total: 14000, transport: 3200, hotel: 7800, food: 2000, local: 1000 }
    },
    idealDuration: { min: 1, max: 2 },
    bestMonths: [2, 3, 4, 9, 10, 11, 12],
    monthlyCrowd: { 1:"Moderate",2:"Moderate",3:"High",4:"High",5:"High",6:"High",7:"Very High",8:"Moderate",9:"Moderate",10:"High",11:"High",12:"Moderate" },
    weatherComfort: "Mild winters, warm summers",
    avoidTags: ["crowds"],
    activities: ["Har Ki Pauri evening Aarti", "Mansa Devi ropeway", "Chandi Devi temple", "Chotiwala street food"],
    pros: ["Very budget-friendly", "Direct fast trains from New Delhi"],
    cons: ["Very crowded during festival dates & Kanwar Yatra"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Mussoorie",
    interests: ["Mountains", "Nature", "Relaxation", "Sightseeing", "Shopping"],
    travelTimeFromDelhi: "6.5 – 7 hrs (via Dehradun)",
    travelHours: 6.8,
    costs: {
      budget: { total: 4800, transport: 1300, hotel: 1800, food: 1000, local: 700 },
      mid: { total: 9600, transport: 2200, hotel: 4700, food: 1700, local: 1000 },
      premium: { total: 23000, transport: 4800, hotel: 13500, food: 3200, local: 1500 }
    },
    idealDuration: { min: 2, max: 4 },
    bestMonths: [3, 4, 5, 6, 9, 10, 11, 12],
    monthlyCrowd: { 1:"Moderate",2:"Moderate",3:"Moderate",4:"High",5:"Very High",6:"Very High",7:"Low",8:"Low",9:"Moderate",10:"High",11:"Moderate",12:"High" },
    weatherComfort: "Cool mountain breeze (5°C–22°C); chilly Dec–Feb",
    avoidTags: ["crowds", "long journeys"],
    activities: ["Landour Char Dukan walk", "Lal Tibba viewpoint", "Camel's Back Road", "Mall Road & Kempty Falls"],
    pros: ["Classic Himalayan hill-station charm", "Quiet heritage trails in Landour"],
    cons: ["Heavy summer & Christmas traffic jams"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Nainital",
    interests: ["Mountains", "Nature", "Relaxation", "Sightseeing"],
    travelTimeFromDelhi: "6.5 – 7.5 hrs (NH-9 via Haldwani)",
    travelHours: 7.0,
    costs: {
      budget: { total: 4700, transport: 1300, hotel: 1700, food: 1000, local: 700 },
      mid: { total: 9400, transport: 2200, hotel: 4500, food: 1700, local: 1000 },
      premium: { total: 21500, transport: 4500, hotel: 12500, food: 3000, local: 1500 }
    },
    idealDuration: { min: 2, max: 4 },
    bestMonths: [3, 4, 5, 6, 9, 10, 11, 12],
    monthlyCrowd: { 1:"Moderate",2:"Moderate",3:"Moderate",4:"High",5:"Very High",6:"Very High",7:"Low",8:"Low",9:"Moderate",10:"High",11:"Moderate",12:"High" },
    weatherComfort: "Crisp lake weather (6°C–23°C)",
    avoidTags: ["long journeys", "crowds"],
    activities: ["Naini Lake boating", "Snow View Point cable car", "Bhimtal & Sattal lake hopping", "Tibetan Market"],
    pros: ["Scenic Kumaon lakes", "Great for relaxed family & friend groups"],
    cons: ["Parking bottlenecks in peak May–June"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Shimla",
    interests: ["Mountains", "Historical places", "Sightseeing", "Shopping", "Relaxation"],
    travelTimeFromDelhi: "7.5 – 8.5 hrs (NH-44 & NH-5 via Chandigarh)",
    travelHours: 8.0,
    costs: {
      budget: { total: 5200, transport: 1400, hotel: 1900, food: 1100, local: 800 },
      mid: { total: 10500, transport: 2500, hotel: 5000, food: 1800, local: 1200 },
      premium: { total: 24000, transport: 5000, hotel: 14000, food: 3300, local: 1700 }
    },
    idealDuration: { min: 3, max: 4 },
    bestMonths: [3, 4, 5, 6, 9, 10, 11, 12],
    monthlyCrowd: { 1:"High",2:"Moderate",3:"Moderate",4:"High",5:"Very High",6:"Very High",7:"Low",8:"Low",9:"Moderate",10:"High",11:"Moderate",12:"Very High" },
    weatherComfort: "Cool colonial hill climate; snow possibility late Dec–Feb",
    avoidTags: ["long journeys", "crowds"],
    activities: ["The Ridge & Mall Road", "Jakhoo Temple", "Kufri & Mashobra pine trails", "Toy train ride"],
    pros: ["Iconic heritage architecture", "Easy extension to Mashobra/Kufri"],
    cons: ["Longer 8-hour drive from Delhi"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Amritsar",
    interests: ["Historical places", "Sightseeing", "Shopping"],
    travelTimeFromDelhi: "6 – 7 hrs (Shatabdi / Vande Bharat / NH-44)",
    travelHours: 6.2,
    costs: {
      budget: { total: 4300, transport: 1300, hotel: 1400, food: 900, local: 700 },
      mid: { total: 8600, transport: 2200, hotel: 3900, food: 1500, local: 1000 },
      premium: { total: 19000, transport: 4200, hotel: 10800, food: 2600, local: 1400 }
    },
    idealDuration: { min: 2, max: 3 },
    bestMonths: [10, 11, 12, 1, 2, 3],
    monthlyCrowd: { 1:"High",2:"High",3:"Moderate",4:"Moderate",5:"Low",6:"Low",7:"Moderate",8:"Moderate",9:"Moderate",10:"High",11:"Very High",12:"High" },
    weatherComfort: "Crisp pleasant winters; hot May–Jun",
    avoidTags: ["excessive heat"],
    activities: ["Golden Temple & Langar", "Jallianwala Bagh & Partition Museum", "Wagah Border ceremony", "Amritsari kulcha trail"],
    pros: ["Unmatched culinary & cultural heritage", "Smooth fast train connectivity"],
    cons: ["Hot in peak summer"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Manali",
    interests: ["Mountains", "Adventure", "Nature", "Relaxation"],
    travelTimeFromDelhi: "11 – 12.5 hrs (Overnight Volvo / NH-3)",
    travelHours: 11.5,
    costs: {
      budget: { total: 6500, transport: 2000, hotel: 2200, food: 1300, local: 1000 },
      mid: { total: 12800, transport: 3200, hotel: 5800, food: 2200, local: 1600 },
      premium: { total: 28000, transport: 6500, hotel: 15500, food: 3800, local: 2200 }
    },
    idealDuration: { min: 3, max: 5 },
    bestMonths: [3, 4, 5, 6, 9, 10, 11, 12],
    monthlyCrowd: { 1:"High",2:"Moderate",3:"Moderate",4:"High",5:"Very High",6:"Very High",7:"Low",8:"Low",9:"Moderate",10:"High",11:"Moderate",12:"Very High" },
    weatherComfort: "Alpine cool; sub-zero snow in winter",
    avoidTags: ["long journeys"],
    activities: ["Solang Valley & Atal Tunnel", "Old Manali cafes", "Hadimba Devi Temple", "Jogini Waterfall trek"],
    pros: ["High-altitude snow & adventure", "Vibrant backpacker & cafe culture"],
    cons: ["Long 12-hour journey from Delhi", "Needs at least 3–4 days"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  },
  {
    name: "Udaipur",
    interests: ["Historical places", "Relaxation", "Sightseeing", "Shopping", "Beaches"],
    travelTimeFromDelhi: "10 – 11 hrs overnight train/drive (or 1h 20m flight)",
    travelHours: 10.5,
    costs: {
      budget: { total: 6800, transport: 2200, hotel: 2300, food: 1300, local: 1000 },
      mid: { total: 13500, transport: 3800, hotel: 6200, food: 2200, local: 1300 },
      premium: { total: 32000, transport: 7500, hotel: 18500, food: 4000, local: 2000 }
    },
    idealDuration: { min: 3, max: 4 },
    bestMonths: [9, 10, 11, 12, 1, 2, 3],
    monthlyCrowd: { 1:"High",2:"High",3:"Moderate",4:"Low",5:"Low",6:"Low",7:"Moderate",8:"Moderate",9:"Moderate",10:"High",11:"Very High",12:"Very High" },
    weatherComfort: "Romantic lakeside winters; warm Apr–Jun",
    avoidTags: ["long journeys", "excessive heat"],
    activities: ["Lake Pichola sunset boat ride", "City Palace", "Sajjangarh Monsoon Palace", "Ambrai Ghat dining"],
    pros: ["Stunning lakeside palaces & sunsets", "Great for relaxed group getaways"],
    cons: ["Longer road/rail distance from Delhi"],
    confidence: "Editorial Estimate (High Confidence)",
    lastReviewed: "2026-11-01"
  }
];

function analyzeDates(members) {
  const active = members.filter(m => m.preferences && m.preferences.submitted && m.preferences.availableDates?.length);
  if (!active.length) return { commonDates: [], bestDates: [], missingMembers: [], advice: "Waiting for members to submit available dates." };

  const dateCounts = {};
  active.forEach(m => {
    [...new Set(m.preferences.availableDates)].forEach(d => {
      dateCounts[d] = (dateCounts[d] || 0) + 1;
    });
  });

  const allDates = Object.keys(dateCounts).sort();
  const maxCount = Math.max(...Object.values(dateCounts));
  const bestDates = allDates.filter(d => dateCounts[d] === maxCount);
  const commonDates = maxCount === active.length ? bestDates : [];

  const missingMembers = [];
  if (!commonDates.length && bestDates.length) {
    const targetDate = new Date(bestDates[0]);
    active.forEach(m => {
      if (!m.preferences.availableDates.includes(bestDates[0])) {
        let minDiff = null;
        m.preferences.availableDates.forEach(md => {
          const diff = Math.round(Math.abs(new Date(md) - targetDate) / (1000 * 60 * 60 * 24));
          if (minDiff === null || diff < minDiff) minDiff = diff;
        });
        missingMembers.push({
          name: m.name,
          adjustDays: minDiff !== null ? minDiff : "N/A"
        });
      }
    });
  }

  return {
    totalSubmitted: active.length,
    commonDates,
    bestDates,
    attendingCount: maxCount,
    missingMembers,
    advice: commonDates.length
      ? `All ${active.length} members are free on ${commonDates.join(", ")}.`
      : `No 100% overlap. ${bestDates.join(", ")} works for ${maxCount}/${active.length} members.`
  };
}

function analyzeBudget(members, mode = "lowest") {
  const budgets = members
    .filter(m => m.preferences && m.preferences.submitted && m.preferences.budgetPerPerson)
    .map(m => m.preferences.budgetPerPerson)
    .sort((a, b) => a - b);

  if (!budgets.length) return { limit: 8000, mode, submittedCount: 0 };

  let limit = budgets[0];
  if (mode === "median") {
    const mid = Math.floor(budgets.length / 2);
    limit = budgets.length % 2 !== 0 ? budgets[mid] : Math.round((budgets[mid - 1] + budgets[mid]) / 2);
  }
  return { limit, mode, lowest: budgets[0], highest: budgets[budgets.length - 1], submittedCount: budgets.length };
}

function recommendDestinations(members, budgetMode = "lowest") {
  const submitted = members.filter(m => m.preferences && m.preferences.submitted);
  const dateAnalysis = analyzeDates(submitted);
  const budgetAnalysis = analyzeBudget(submitted, budgetMode);
  const limit = budgetAnalysis.limit;

  const targetMonth = dateAnalysis.bestDates.length
    ? new Date(dateAnalysis.bestDates[0]).getMonth() + 1
    : new Date().getMonth() + 1;

  const groupInterests = {};
  const groupAvoid = new Set();
  const preferredNames = new Set();
  let minDur = 2, maxDur = 4;

  if (submitted.length) {
    minDur = Math.max(...submitted.map(m => m.preferences.minDays || 1));
    maxDur = Math.min(...submitted.map(m => m.preferences.maxDays || 7));
    if (maxDur < minDur) maxDur = minDur;

    submitted.forEach(m => {
      (m.preferences.interests || []).forEach(i => { groupInterests[i] = (groupInterests[i] || 0) + 1; });
      (m.preferences.avoid || []).forEach(a => groupAvoid.add(a.toLowerCase()));
      (m.preferences.preferredDestinations || []).forEach(p => preferredNames.add(p.toLowerCase()));
    });
  }

  const scored = DESTINATIONS.map(dest => {
    // Pick best tier that fits strictly within group budget limit
    let tierKey = "budget";
    if (dest.costs.premium.total <= limit) tierKey = "premium";
    else if (dest.costs.mid.total <= limit) tierKey = "mid";

    const costObj = dest.costs[tierKey];
    const fitsBudget = costObj.total <= limit;

    // 1. Interest score (0-40)
    const totalInterestVotes = Object.values(groupInterests).reduce((a, b) => a + b, 0) || 1;
    let matchedVotes = 0;
    dest.interests.forEach(tag => { if (groupInterests[tag]) matchedVotes += groupInterests[tag]; });
    let interestScore = submitted.length ? Math.round((matchedVotes / totalInterestVotes) * 40) : 28;
    if (preferredNames.has(dest.name.toLowerCase())) interestScore = Math.min(40, interestScore + 8);

    // 2. Budget fit score (0-25)
    const budgetScore = fitsBudget ? 25 : 0;

    // 3. Seasonal & weather comfort (0-15)
    const inSeason = dest.bestMonths.includes(targetMonth);
    const seasonScore = inSeason ? 15 : 6;

    // 4. Crowd & avoidance fit (0-10)
    const crowdLevel = dest.monthlyCrowd[targetMonth] || "Moderate";
    let avoidPenalty = 0;
    if (groupAvoid.has("crowds") && (crowdLevel === "High" || crowdLevel === "Very High")) avoidPenalty += 5;
    if (groupAvoid.has("excessive heat") && !inSeason && [4, 5, 6].includes(targetMonth)) avoidPenalty += 5;
    if (groupAvoid.has("long journeys") && dest.travelHours > 6.5) avoidPenalty += 5;
    const avoidScore = Math.max(0, 10 - avoidPenalty);

    // 5. Duration & travel time fit (0-10)
    const durFit = (dest.idealDuration.min <= maxDur && dest.idealDuration.max >= minDur) ? 10 : 5;

    const totalScore = Math.min(100, interestScore + budgetScore + seasonScore + avoidScore + durFit);

    return {
      destination: dest.name,
      fitsBudget,
      tierUsed: tierKey,
      suitableDates: dateAnalysis.bestDates.length ? dateAnalysis.bestDates.join(", ") : "Flexible upcoming weekend",
      suggestedDuration: `${dest.idealDuration.min}–${dest.idealDuration.max} days`,
      estimatedPerPersonCost: costObj.total,
      breakdown: costObj,
      travelTimeFromDelhi: dest.travelTimeFromDelhi,
      activities: dest.activities,
      interestMatchScore: totalScore,
      scoreExplanation: `Interest fit (${interestScore}/40) + Budget fit (${budgetScore}/25) + Season (${seasonScore}/15) + Avoidance/Crowd (${avoidScore}/10) + Duration (${durFit}/10)`,
      seasonalSuitability: inSeason ? `Ideal in month ${targetMonth} (${dest.weatherComfort})` : `Off-peak in month ${targetMonth} (${dest.weatherComfort})`,
      crowdLevel,
      pros: dest.pros,
      cons: dest.cons,
      reason: `Matches ${dest.interests.slice(0, 2).join(" & ")} within ₹${limit.toLocaleString("en-IN")} (${tierKey} tier) and ${dest.travelTimeFromDelhi.split("(")[0].trim()} from Delhi.`,
      confidence: dest.confidence,
      lastReviewed: dest.lastReviewed
    };
  });

  // Never silently recommend a trip exceeding selected budget
  const withinBudget = scored.filter(d => d.fitsBudget).sort((a, b) => b.interestMatchScore - a.interestMatchScore);
  return {
    dateAnalysis,
    budgetAnalysis,
    recommendations: withinBudget.slice(0, 3),
    excludedOverBudgetCount: scored.length - withinBudget.length
  };
}

module.exports = { DESTINATIONS, analyzeDates, analyzeBudget, recommendDestinations };