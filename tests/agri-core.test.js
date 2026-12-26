const assert = require('node:assert/strict');
const AgriCore = require('../src/agri-core.js');

function pixels(colors) {
  const data = new Uint8ClampedArray(colors.length * 4);
  colors.forEach((c, i) => data.set([...c, 255], i * 4));
  return data;
}
const healthy = AgriCore.analyzePixels(pixels(Array(100).fill([34, 160, 60])), 10, 10);
assert.equal(healthy.greenPct, 100);
assert.ok(healthy.healthScore > 90);

const diseased = AgriCore.analyzePixels(pixels([...Array(55).fill([34,160,60]), ...Array(25).fill([210,180,40]), ...Array(20).fill([130,75,30])]), 10, 10);
assert.ok(diseased.lesionPct >= 15);
assert.ok(diseased.healthScore < healthy.healthScore);

const diagnosis = AgriCore.diagnose({ crop:'tomato', metrics:diseased, symptoms:['spots','yellowing'], humidity:88, rainMm:12 });
assert.equal(diagnosis.key, 'fungal');
assert.equal(diagnosis.schedule.length, 4);

assert.ok(AgriCore.diseaseRisk({tempC:28,humidity:92,rainMm:20,leafWetHours:10}).score >= 75);
const fert = AgriCore.fertilizerPlan({areaAcre:2,targetN:40,targetP:20,targetK:20});
assert.ok(fert.ureaKg > 0 && fert.dapKg > 0 && fert.mopKg > 0);
assert.deepEqual(AgriCore.sprayPlan({areaAcre:1,waterPerAcre:200,productMlPerLitre:2,tankLitres:16}).productPerTankMl, 32);
assert.ok(AgriCore.seedPlan({areaAcre:1,rowCm:60,plantCm:45}).plants > 14000);
assert.equal(AgriCore.profitPlan({areaAcre:1,yieldQuintalPerAcre:80,pricePerQuintal:2000,costPerAcre:45000}).profit, 115000);
console.log('AgriSense core tests passed');
