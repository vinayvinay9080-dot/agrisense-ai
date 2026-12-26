'use strict';
const $ = id => document.getElementById(id);
const canvas = $('leafCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let hasImage = false;
let lastReport = null;

const cropNames = { tomato:'Tomato', chilli:'Chilli', brinjal:'Brinjal', paddy:'Paddy / Rice', maize:'Maize', banana:'Banana', mango:'Mango', generic:'Other crop' };
const library = [
  ['Tomato','Early blight','Brown rings, yellow halo, older leaves first','Remove infected leaves, mulch soil, avoid overhead watering.'],
  ['Tomato','Bacterial spot','Small dark water-soaked spots','Keep foliage dry, clean tools, confirm before bactericide.'],
  ['Chilli','Anthracnose','Sunken dark spots on fruit and leaves','Remove infected fruit, improve drainage and spacing.'],
  ['Chilli','Leaf curl complex','Curling, stunting, mosaic','Control whitefly/thrips, remove severe plants, use healthy seedlings.'],
  ['Paddy','Rice blast','Spindle-shaped grey spots with brown border','Avoid excess nitrogen, maintain water, scout neck blast.'],
  ['Paddy','Bacterial leaf blight','Yellow-white streaks from leaf tip','Use clean seed, balanced fertilizer, avoid field flooding spread.'],
  ['Maize','Northern leaf blight','Long grey-green cigar-shaped lesions','Rotate crop, remove residue, choose resistant hybrid.'],
  ['Banana','Sigatoka leaf spot','Yellow streaks turning brown/black','Remove old leaves, improve drainage and spacing.'],
  ['Mango','Anthracnose','Black spots on leaves, flowers and fruit','Prune dead twigs, remove fallen fruit, protect flowering stage.'],
  ['All crops','Nutrient deficiency','Uniform yellowing or purple/bronze leaves','Soil test first; apply balanced fertilizer in split doses.'],
  ['All crops','Aphid / whitefly','Sticky leaves, insects under leaf, curling','Yellow traps, neem-based options where suitable, protect beneficial insects.'],
  ['All crops','Caterpillar damage','Holes, cut leaves, frass','Hand-pick early, pheromone traps, identify before spraying.']
];
const checklistItems = ['Scout 20 plants from different field corners','Check underside of leaves for insects','Remove badly infected leaves safely','Check soil moisture before irrigation','Clean tools after infected plants','Record fertilizer, spray and rainfall in diary','Inspect traps and field borders','Plan next scan date'];

function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); }
function money(v){ return '₹' + Number(v).toLocaleString('en-IN'); }
function diary(){ try{return JSON.parse(localStorage.getItem('agrisense-diary')||'[]')}catch{return[]} }
function setDiary(items){ localStorage.setItem('agrisense-diary',JSON.stringify(items)); renderDiary(); }

document.querySelectorAll('.bottom-nav button').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active'); $('tab-'+btn.dataset.tab).classList.add('active'); window.scrollTo({top:0,behavior:'smooth'});
}));

function drawLeaf(diseased){
  canvas.width=720; canvas.height=540;
  const bg=ctx.createLinearGradient(0,0,720,540); bg.addColorStop(0,'#fefce8'); bg.addColorStop(1,'#dcfce7');
  ctx.fillStyle=bg; ctx.fillRect(0,0,720,540);
  ctx.save(); ctx.translate(360,270); ctx.rotate(-0.18);
  const leaf=ctx.createLinearGradient(-260,-160,260,160); leaf.addColorStop(0,'#22c55e'); leaf.addColorStop(.55,'#15803d'); leaf.addColorStop(1,'#166534');
  ctx.fillStyle=leaf; ctx.beginPath(); ctx.moveTo(-285,0); ctx.bezierCurveTo(-170,-190,155,-205,292,0); ctx.bezierCurveTo(155,205,-170,190,-285,0); ctx.fill();
  ctx.strokeStyle='#bbf7d0'; ctx.lineWidth=7; ctx.beginPath(); ctx.moveTo(-285,0); ctx.lineTo(292,0); ctx.stroke();
  ctx.lineWidth=3; ctx.globalAlpha=.75;
  for(let x=-220;x<260;x+=55){ctx.beginPath();ctx.moveTo(x,0);ctx.quadraticCurveTo(x+35,-62,x+82,-112);ctx.stroke();ctx.beginPath();ctx.moveTo(x,0);ctx.quadraticCurveTo(x+35,62,x+82,112);ctx.stroke();}
  ctx.globalAlpha=1;
  if(diseased){
    const spots=[[-190,-55,42],[-95,72,55],[5,-82,38],[92,48,64],[178,-38,45],[35,112,30],[-150,105,28]];
    spots.forEach(([x,y,r])=>{
      ctx.fillStyle='#facc15'; ctx.beginPath(); ctx.arc(x,y,r*1.35,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#92400e'; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#451a03'; ctx.beginPath(); ctx.arc(x,y,r*.48,0,Math.PI*2); ctx.fill();
    });
    ctx.fillStyle='#eab308'; ctx.globalAlpha=.55; ctx.beginPath(); ctx.ellipse(220,105,95,42,.4,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
  }
  ctx.restore();
  ctx.fillStyle='#14532d'; ctx.font='bold 25px system-ui'; ctx.fillText(diseased?'Teacher demo: diseased leaf':'Teacher demo: healthy leaf',24,505);
  hasImage=true; $('photoHint').style.display='none';
}
$('demoLeafBtn').addEventListener('click',()=>{drawLeaf(true); document.querySelector('[value="spots"]').checked=true; document.querySelector('[value="yellowing"]').checked=true; toast('Demo diseased leaf ready. Tap Analyze Leaf.');});
$('healthyLeafBtn').addEventListener('click',()=>{drawLeaf(false); document.querySelectorAll('#symptoms input').forEach(i=>i.checked=false); toast('Demo healthy leaf ready.');});

$('photoInput').addEventListener('change',e=>{
  const file=e.target.files[0]; if(!file)return;
  const img=new Image(); const url=URL.createObjectURL(file);
  img.onload=()=>{ const scale=Math.min(900/img.width,720/img.height,1); canvas.width=Math.round(img.width*scale); canvas.height=Math.round(img.height*scale); ctx.drawImage(img,0,0,canvas.width,canvas.height); URL.revokeObjectURL(url); hasImage=true; $('photoHint').style.display='none'; toast('Leaf photo loaded. Tap Analyze Leaf.'); };
  img.onerror=()=>toast('Could not open that photo. Try another image.');
  img.src=url;
});

function metricBar(label,value,color){ return `<div class="metric"><span>${label}</span><div class="bar"><i style="width:${Math.min(100,value)}%;background:${color}"></i></div><strong>${value}%</strong></div>`; }
$('analyzeBtn').addEventListener('click',()=>{
  if(!hasImage){ toast('First take a leaf photo or tap Demo diseased leaf.'); return; }
  const image=ctx.getImageData(0,0,canvas.width,canvas.height);
  const metrics=AgriCore.analyzePixels(image.data,canvas.width,canvas.height);
  const symptoms=[...document.querySelectorAll('#symptoms input:checked')].map(i=>i.value);
  const input={crop:$('crop').value,stage:$('stage').value,symptoms,metrics,tempC:+$('tempC').value,humidity:+$('humidity').value,rainMm:+$('rainMm').value};
  const diagnosis=AgriCore.diagnose(input);
  const risk=AgriCore.diseaseRisk({tempC:input.tempC,humidity:input.humidity,rainMm:input.rainMm,leafWetHours:input.humidity>=85?8:4,soilMoisture:60});
  lastReport={id:Date.now(),date:new Date().toLocaleString('en-IN'),crop:cropNames[input.crop],stage:input.stage,symptoms,metrics,diagnosis,risk,weather:{tempC:input.tempC,humidity:input.humidity,rainMm:input.rainMm}};
  $('resultTitle').textContent=diagnosis.title;
  $('healthScore').textContent=metrics.healthScore;
  $('severityBadge').textContent='Severity: '+diagnosis.severity;
  $('confidenceBadge').textContent='Screening confidence: '+diagnosis.confidence+'%';
  $('riskBadge').textContent='Weather disease risk: '+risk.level+' ('+risk.score+'/100)';
  $('metricBars').innerHTML=metricBar('Healthy green',metrics.greenPct,'#16a34a')+metricBar('Yellow area',metrics.yellowPct,'#eab308')+metricBar('Brown lesion',metrics.brownPct,'#92400e')+metricBar('Dark area',metrics.darkPct,'#292524')+metricBar('Leaf coverage',metrics.coveragePct,'#0ea5e9');
  $('actionList').innerHTML=diagnosis.actions.map(a=>`<li>${a}</li>`).join('');
  $('scheduleList').innerHTML=diagnosis.schedule.map(s=>`<div><strong>${s.day}</strong><p>${s.task}</p></div>`).join('');
  $('altList').innerHTML=diagnosis.alternatives.map(a=>`<span>${a.title}</span>`).join('');
  $('resultCard').classList.remove('hidden');
  $('resultCard').scrollIntoView({behavior:'smooth',block:'start'});
});

function reportText(r=lastReport){
  if(!r)return '';
  return `AgriSense AI Report — Built by Vinay\nDate: ${r.date}\nCrop: ${r.crop} (${r.stage})\nPossible issue: ${r.diagnosis.title}\nHealth score: ${r.metrics.healthScore}/100\nSeverity: ${r.diagnosis.severity}\nConfidence: ${r.diagnosis.confidence}%\nGreen/Yellow/Brown: ${r.metrics.greenPct}% / ${r.metrics.yellowPct}% / ${r.metrics.brownPct}%\nWeather risk: ${r.risk.level} (${r.risk.score}/100)\n\nWhat to do:\n${r.diagnosis.actions.map((a,i)=>`${i+1}. ${a}`).join('\n')}\n\nScreening aid only. Confirm serious disease with local agriculture officer.`;
}
$('saveBtn').addEventListener('click',()=>{ if(!lastReport)return toast('Analyze a leaf first.'); const items=diary(); items.unshift(lastReport); setDiary(items.slice(0,100)); toast('Saved to Farmer Diary ✅'); });
$('shareBtn').addEventListener('click',()=>{ if(!lastReport)return toast('Analyze a leaf first.'); window.open('https://wa.me/?text='+encodeURIComponent(reportText()),'_blank'); });
$('downloadBtn').addEventListener('click',()=>{ if(!lastReport)return toast('Analyze a leaf first.'); const blob=new Blob([reportText()],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='AgriSense-Report-by-Vinay.txt'; a.click(); URL.revokeObjectURL(a.href); });
$('voiceBtn').addEventListener('click',()=>{
  if(!lastReport)return toast('Analyze a leaf first.');
  const lang=$('voiceLang').value; const r=lastReport;
  const text = lang==='kn-IN' ? `AgriSense AI ವರದಿ. ಬೆಳೆ ${r.crop}. ಆರೋಗ್ಯ ಅಂಕ ${r.metrics.healthScore}. ಸಾಧ್ಯವಾದ ಸಮಸ್ಯೆ ${r.diagnosis.title}. ಮೊದಲು ಕೆಟ್ಟ ಎಲೆಗಳನ್ನು ತೆಗೆದುಹಾಕಿ. ಮೂರು ದಿನಗಳ ನಂತರ ಮತ್ತೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ. ಗಂಭೀರ ಸಮಸ್ಯೆ ಇದ್ದರೆ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.`
    : lang==='hi-IN' ? `AgriSense AI रिपोर्ट। फसल ${r.crop}। स्वास्थ्य स्कोर ${r.metrics.healthScore}। संभावित समस्या ${r.diagnosis.title}। पहले खराब पत्ते हटाएं। तीन दिन बाद फिर स्कैन करें। गंभीर समस्या हो तो कृषि अधिकारी से संपर्क करें।`
    : `AgriSense AI report. Crop ${r.crop}. Health score ${r.metrics.healthScore} out of 100. Possible issue: ${r.diagnosis.title}. ${r.diagnosis.actions[0]} Re-scan after three days. Confirm serious disease with a local agriculture officer.`;
  speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang=lang; u.rate=.92; speechSynthesis.speak(u);
});

const num=id=>Number($(id).value)||0;
document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>{
  const tool=btn.dataset.tool;
  if(tool==='risk'){ const r=AgriCore.diseaseRisk({tempC:num('riskTemp'),humidity:num('riskHumidity'),rainMm:num('riskRain'),leafWetHours:num('leafWet'),soilMoisture:num('soilMoisture')}); $('riskOut').innerHTML=`<strong>Disease risk: ${r.level} — ${r.score}/100</strong><br>${r.advice}<br>${num('soilMoisture')<30?'💧 Soil looks dry: irrigate early morning.':num('soilMoisture')>85?'⚠️ Soil is very wet: delay irrigation and improve drainage.':'✅ Soil moisture is in a workable range.'}`; }
  if(tool==='fertilizer'){ const r=AgriCore.fertilizerPlan({areaAcre:num('fertArea'),targetN:num('targetN'),targetP:num('targetP'),targetK:num('targetK')}); $('fertOut').innerHTML=`<strong>Urea:</strong> ${r.ureaKg} kg (${r.ureaBags} bags)<br><strong>DAP:</strong> ${r.dapKg} kg (${r.dapBags} bags)<br><strong>MOP:</strong> ${r.mopKg} kg (${r.mopBags} bags)<br><small>${r.note}</small>`; }
  if(tool==='spray'){ const r=AgriCore.sprayPlan({areaAcre:num('sprayArea'),waterPerAcre:num('waterPerAcre'),productMlPerLitre:num('productRate'),tankLitres:num('tankLitres')}); $('sprayOut').innerHTML=`<strong>Total water:</strong> ${r.totalWaterLitres} L<br><strong>Total product:</strong> ${r.totalProductMl} ml<br><strong>Per tank:</strong> ${r.productPerTankMl} ml<br><strong>Tanks needed:</strong> ${r.tanks}<br><small>${r.note}</small>`; }
  if(tool==='seed'){ const r=AgriCore.seedPlan({areaAcre:num('seedArea'),rowCm:num('rowCm'),plantCm:num('plantCm'),germinationPct:num('germination')}); $('seedOut').innerHTML=`<strong>Plant population:</strong> ${r.plants.toLocaleString('en-IN')} plants<br><strong>Seeds to arrange:</strong> ${r.seedsNeeded.toLocaleString('en-IN')} seeds<br><small>Keep extra seedlings for gap filling.</small>`; }
  if(tool==='profit'){ const r=AgriCore.profitPlan({areaAcre:num('profitArea'),yieldQuintalPerAcre:num('yieldQ'),pricePerQuintal:num('priceQ'),costPerAcre:num('costAcre')}); $('profitOut').innerHTML=`<strong>Expected revenue:</strong> ${money(r.revenue)}<br><strong>Total cost:</strong> ${money(r.cost)}<br><strong>Expected profit:</strong> ${money(r.profit)}<br><strong>Break-even price:</strong> ${money(r.breakEvenPrice)} / quintal`; }
}));

function renderLibrary(){
  const q=$('librarySearch').value.toLowerCase();
  $('libraryList').innerHTML=library.filter(x=>x.join(' ').toLowerCase().includes(q)).map(x=>`<article class="library-item"><span class="tag">${x[0]}</span><h3>${x[1]}</h3><p><strong>Symptoms:</strong> ${x[2]}</p><p><strong>First steps:</strong> ${x[3]}</p></article>`).join('')||'<p>No matching problem found.</p>';
}
$('librarySearch').addEventListener('input',renderLibrary); renderLibrary();

function renderChecklist(){
  const saved=JSON.parse(localStorage.getItem('agrisense-checklist')||'[]');
  $('checklist').innerHTML=checklistItems.map((item,i)=>`<label class="check"><input type="checkbox" data-check="${i}" ${saved.includes(i)?'checked':''}><span>${item}</span></label>`).join('');
  document.querySelectorAll('[data-check]').forEach(c=>c.addEventListener('change',()=>{ const done=[...document.querySelectorAll('[data-check]:checked')].map(x=>+x.dataset.check); localStorage.setItem('agrisense-checklist',JSON.stringify(done)); }));
}
renderChecklist();

function renderDiary(){
  const items=diary(); $('scanCount').textContent=items.length;
  $('diaryList').innerHTML=items.length?items.map((r,i)=>`<article class="diary-item"><span class="tag">${r.crop}</span><span class="tag">Health ${r.metrics.healthScore}/100</span><h3>${r.diagnosis.title}</h3><p>${r.date} • Severity: ${r.diagnosis.severity} • Risk: ${r.risk.level}</p><div class="actions"><button class="btn" data-share-diary="${i}">WhatsApp</button><button class="btn danger" data-delete-diary="${i}">Delete</button></div></article>`).join(''):'<p>No saved scans yet. Analyze a leaf and tap “Save to diary”.</p>';
  document.querySelectorAll('[data-delete-diary]').forEach(b=>b.addEventListener('click',()=>{const x=diary();x.splice(+b.dataset.deleteDiary,1);setDiary(x);}));
  document.querySelectorAll('[data-share-diary]').forEach(b=>b.addEventListener('click',()=>window.open('https://wa.me/?text='+encodeURIComponent(reportText(diary()[+b.dataset.shareDiary])),'_blank')));
}
renderDiary();
$('clearDiaryBtn').addEventListener('click',()=>{ if(confirm('Clear all saved AgriSense diary reports?')) setDiary([]); });
$('exportCsvBtn').addEventListener('click',()=>{
  const rows=[['Date','Crop','Stage','Possible issue','Health','Severity','Confidence','Risk'],...diary().map(r=>[r.date,r.crop,r.stage,r.diagnosis.title,r.metrics.healthScore,r.diagnosis.severity,r.diagnosis.confidence,r.risk.level])];
  const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='AgriSense-Diary-by-Vinay.csv'; a.click(); URL.revokeObjectURL(a.href);
});
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(()=>{});
