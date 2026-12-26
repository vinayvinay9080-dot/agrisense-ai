(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AgriCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
  const round = (v, d = 1) => Math.round((Number(v) || 0) * 10 ** d) / 10 ** d;

  function analyzePixels(data, width, height) {
    let total = 0, leaf = 0, green = 0, yellow = 0, brown = 0, dark = 0, pale = 0;
    const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 90000)));
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const i = (y * width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 20) continue;
        total++;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const isGreen = g > 55 && g >= r * 0.92 && g > b * 1.08;
        const isYellow = r > 125 && g > 105 && b < 125 && Math.abs(r - g) < 95;
        const isBrown = r > 65 && r > g * 1.12 && g > b * 0.95 && r < 220;
        const isDark = max < 72;
        const isPale = min > 165 && max - min < 55;
        if (isGreen || isYellow || isBrown || isDark) leaf++;
        if (isGreen) green++;
        else if (isYellow) yellow++;
        else if (isBrown) brown++;
        else if (isDark) dark++;
        else if (isPale) pale++;
      }
    }
    const base = Math.max(1, leaf);
    const greenPct = green / base * 100;
    const yellowPct = yellow / base * 100;
    const brownPct = brown / base * 100;
    const darkPct = dark / base * 100;
    const lesionPct = clamp(brownPct + darkPct * 0.75, 0, 100);
    const coveragePct = total ? leaf / total * 100 : 0;
    const healthScore = Math.round(clamp(100 - lesionPct * 1.45 - yellowPct * 0.72 - darkPct * 0.35, 2, 99));
    const confidence = Math.round(clamp(42 + coveragePct * 0.55 + Math.min(18, greenPct * 0.18), 35, 94));
    return {
      greenPct: round(greenPct), yellowPct: round(yellowPct), brownPct: round(brownPct),
      darkPct: round(darkPct), palePct: round(total ? pale / total * 100 : 0),
      lesionPct: round(lesionPct), coveragePct: round(coveragePct),
      healthScore, confidence
    };
  }

  const cropIssues = {
    tomato: ['Early blight / fungal leaf spot', 'Bacterial spot', 'Nutrient deficiency'],
    chilli: ['Anthracnose / fungal leaf spot', 'Leaf curl stress', 'Nutrient deficiency'],
    brinjal: ['Fungal leaf spot', 'Bacterial wilt risk', 'Nutrient deficiency'],
    paddy: ['Rice blast / fungal spot', 'Bacterial leaf blight', 'Nutrient deficiency'],
    maize: ['Northern leaf blight', 'Bacterial leaf streak', 'Nutrient deficiency'],
    banana: ['Sigatoka leaf spot', 'Bacterial wilt risk', 'Nutrient deficiency'],
    mango: ['Anthracnose leaf spot', 'Powdery mildew stress', 'Nutrient deficiency'],
    generic: ['Fungal leaf spot', 'Bacterial leaf blight', 'Nutrient deficiency']
  };

  function diagnose(input) {
    const m = input.metrics || {};
    const symptoms = new Set(input.symptoms || []);
    const crop = cropIssues[input.crop] ? input.crop : 'generic';
    const scores = { fungal: 0, bacterial: 0, nutrient: 0, viral: 0, pest: 0, healthy: 0 };
    scores.fungal += (m.brownPct || 0) * 1.5 + (m.darkPct || 0) * 0.8;
    scores.bacterial += (m.brownPct || 0) * 0.75 + (m.yellowPct || 0) * 0.45;
    scores.nutrient += (m.yellowPct || 0) * 1.55;
    scores.healthy += Math.max(0, (m.greenPct || 0) - 45) * 1.4;
    if (symptoms.has('spots')) scores.fungal += 24;
    if (symptoms.has('water-soaked')) scores.bacterial += 28;
    if (symptoms.has('yellowing')) scores.nutrient += 24;
    if (symptoms.has('curling') || symptoms.has('mosaic')) scores.viral += 34;
    if (symptoms.has('holes') || symptoms.has('insects')) scores.pest += 36;
    if (symptoms.has('wilting')) { scores.bacterial += 14; scores.nutrient += 8; }
    if ((input.humidity || 0) >= 80) { scores.fungal += 14; scores.bacterial += 10; }
    if ((input.rainMm || 0) >= 10) { scores.fungal += 10; scores.bacterial += 8; }
    if ((m.healthScore || 0) >= 88 && symptoms.size === 0) scores.healthy += 35;

    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const key = ranked[0][0];
    const names = {
      fungal: cropIssues[crop][0], bacterial: cropIssues[crop][1], nutrient: cropIssues[crop][2],
      viral: 'Viral mosaic / leaf-curl stress', pest: 'Insect or caterpillar feeding damage', healthy: 'Leaf looks mostly healthy'
    };
    const severity = key === 'healthy' ? 'Low' : (m.lesionPct || 0) >= 28 || (m.healthScore || 100) < 48 ? 'High' : (m.lesionPct || 0) >= 12 || (m.healthScore || 100) < 72 ? 'Moderate' : 'Mild';
    const plans = {
      fungal: ['Remove badly infected leaves and destroy them away from the field.', 'Avoid overhead watering; improve air flow and spacing.', 'Use a locally approved fungicide only as per label and agriculture officer advice.', 'Re-scan after 3 days and compare lesion percentage.'],
      bacterial: ['Remove infected leaves with clean tools; disinfect tools after use.', 'Do not work in the field when leaves are wet.', 'Avoid excess nitrogen and splashing irrigation.', 'Confirm with a local agriculture officer before any bactericide use.'],
      nutrient: ['Check soil moisture first; yellowing can also come from water stress.', 'Do a soil test before adding fertilizer.', 'Apply balanced NPK in split doses instead of one heavy dose.', 'Re-scan after 7 days for new green growth.'],
      viral: ['Remove severely affected plants to reduce spread.', 'Control whitefly/aphid vectors with traps and field sanitation.', 'Do not use infected plants for seed or propagation.', 'Confirm with a plant clinic because viral symptoms need field verification.'],
      pest: ['Inspect leaf undersides in morning/evening and identify the insect.', 'Use pheromone/yellow sticky traps where suitable.', 'Encourage beneficial insects; avoid broad sprays without identification.', 'Use only label-approved pesticide and protective equipment if threshold is crossed.'],
      healthy: ['Continue regular scouting twice a week.', 'Maintain balanced fertilizer and irrigation.', 'Keep field edges and tools clean.', 'Scan again if spots, curling or yellowing appear.']
    };
    return {
      key, title: names[key], severity,
      confidence: Math.round(clamp((m.confidence || 55) * 0.72 + Math.min(24, ranked[0][1] * 0.22), 38, 93)),
      alternatives: ranked.slice(1, 4).map(([k, score]) => ({ key: k, title: names[k], score: round(score) })),
      actions: plans[key],
      schedule: [
        { day: 'Today', task: plans[key][0] },
        { day: 'Day 3', task: 'Re-scan the same crop area and compare health score.' },
        { day: 'Day 7', task: 'Check new leaves, spread, insects and soil moisture.' },
        { day: 'Day 14', task: 'Review recovery; visit agriculture officer if severity increases.' }
      ]
    };
  }

  function diseaseRisk({ tempC = 28, humidity = 70, rainMm = 0, leafWetHours = 4, soilMoisture = 55 } = {}) {
    let score = 0;
    score += humidity >= 90 ? 34 : humidity >= 80 ? 27 : humidity >= 70 ? 18 : humidity >= 55 ? 9 : 2;
    score += tempC >= 22 && tempC <= 32 ? 22 : tempC >= 18 && tempC <= 36 ? 13 : 4;
    score += clamp(rainMm, 0, 40) * 0.65;
    score += clamp(leafWetHours, 0, 14) * 1.7;
    score += soilMoisture > 85 ? 8 : soilMoisture < 25 ? 5 : 0;
    score = Math.round(clamp(score, 0, 100));
    return { score, level: score >= 75 ? 'High' : score >= 50 ? 'Moderate' : score >= 28 ? 'Watch' : 'Low',
      advice: score >= 75 ? 'Scout today, avoid overhead irrigation and remove infected leaves.' : score >= 50 ? 'Scout within 24 hours and keep leaves dry where possible.' : 'Continue routine scouting and balanced irrigation.' };
  }

  function fertilizerPlan({ areaAcre = 1, targetN = 40, targetP = 20, targetK = 20 } = {}) {
    const area = clamp(areaAcre, 0.01, 10000);
    const dapKg = targetP > 0 ? (targetP / 0.46) * area : 0;
    const nFromDap = dapKg * 0.18;
    const ureaKg = Math.max(0, targetN * area - nFromDap) / 0.46;
    const mopKg = targetK > 0 ? (targetK / 0.60) * area : 0;
    return { ureaKg: round(ureaKg), dapKg: round(dapKg), mopKg: round(mopKg),
      ureaBags: round(ureaKg / 45, 2), dapBags: round(dapKg / 50, 2), mopBags: round(mopKg / 50, 2),
      note: 'Planning estimate only. Confirm with soil test and local recommendation.' };
  }

  function sprayPlan({ areaAcre = 1, waterPerAcre = 200, productMlPerLitre = 2, tankLitres = 16 } = {}) {
    const totalWater = clamp(areaAcre, 0.01, 10000) * clamp(waterPerAcre, 1, 2000);
    const totalProductMl = totalWater * clamp(productMlPerLitre, 0, 100);
    return { totalWaterLitres: round(totalWater), totalProductMl: round(totalProductMl),
      productPerTankMl: round(clamp(tankLitres, 1, 1000) * clamp(productMlPerLitre, 0, 100)),
      tanks: round(totalWater / clamp(tankLitres, 1, 1000), 2),
      note: 'Use only the product label rate, protective equipment and pre-harvest interval.' };
  }

  function seedPlan({ areaAcre = 1, rowCm = 60, plantCm = 45, germinationPct = 85 } = {}) {
    const areaM2 = clamp(areaAcre, 0.01, 10000) * 4046.86;
    const plants = areaM2 / ((clamp(rowCm, 5, 500) / 100) * (clamp(plantCm, 5, 500) / 100));
    return { plants: Math.round(plants), seedsNeeded: Math.round(plants / clamp(germinationPct, 10, 100) * 100) };
  }

  function profitPlan({ areaAcre = 1, yieldQuintalPerAcre = 80, pricePerQuintal = 2000, costPerAcre = 45000 } = {}) {
    const revenue = areaAcre * yieldQuintalPerAcre * pricePerQuintal;
    const cost = areaAcre * costPerAcre;
    return { revenue: Math.round(revenue), cost: Math.round(cost), profit: Math.round(revenue - cost),
      breakEvenPrice: yieldQuintalPerAcre > 0 ? Math.round(costPerAcre / yieldQuintalPerAcre) : 0 };
  }

  return { analyzePixels, diagnose, diseaseRisk, fertilizerPlan, sprayPlan, seedPlan, profitPlan, clamp, round };
});
