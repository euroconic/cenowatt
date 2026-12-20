'use strict';
(()=>{
 const form=document.getElementById('energy-calculator');if(!form)return;
 const get=id=>document.getElementById(id),n=id=>get(id).valueAsNumber;
 const money=v=>v.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
 const quantity=v=>v.toLocaleString('pl-PL',{maximumFractionDigits:0});
 const appliances=[['dryer','Suszarka'],['ac','Klimatyzacja'],['boiler','Bojler elektryczny'],['sauna','Sauna / jacuzzi'],['other','Inne urządzenie']];
 function toggle(){for(const id of ['ev','heat',...appliances.map(a=>a[0])]){const on=get(id+'-enabled').checked;get(id+'-fields').hidden=!on;get(id+'-fields').disabled=!on;get(id+'-card').classList.toggle('enabled',on);}}
 function run(){
  toggle();
  if(!form.checkValidity()){get('calc-error').hidden=false;get('calc-results').hidden=true;get('mobile-budget').hidden=true;return;}
  const p={baseKwh:n('base-kwh'),energyRate:n('energy-rate'),distributionRate:n('distribution-rate'),fixedMonthly:n('fixed-monthly'),ev:{enabled:get('ev-enabled').checked,km:n('ev-km'),kwh100:n('ev-use'),efficiency:n('ev-efficiency'),homeShare:n('ev-home')},heat:{enabled:get('heat-enabled').checked,thermalKwh:n('heat-demand'),scop:n('heat-scop'),extraKwh:n('heat-extra')},appliances:appliances.map(([id,name])=>({id,name,enabled:get(id+'-enabled').checked,kwh:n(id+'-kwh')}))};
  try{
   const r=CenowattCalculator.calculate(p);get('calc-error').hidden=true;get('calc-results').hidden=false;
   get('annual-cost').textContent=money(r.annualCost);get('monthly-cost').textContent=money(r.monthlyAverage);get('annual-kwh').textContent=quantity(r.annualKwh);get('extra-kwh').textContent=quantity(r.extraKwh);get('variable-cost').textContent=money(r.variableCost);get('fixed-cost').textContent=money(r.fixedCost);get('lower-cost').textContent=money(r.lowerRateCost);get('higher-cost').textContent=money(r.higherRateCost);
   get('calc-breakdown').replaceChildren(...r.parts.map(part=>{const row=document.createElement('div');row.className='calc-breakdown-row';const heading=document.createElement('div'),label=document.createElement('span'),amount=document.createElement('strong');label.textContent=part.name;amount.textContent=quantity(part.kwh)+' kWh · '+money(part.cost)+' zł';heading.append(label,amount);const rail=document.createElement('div');rail.className='calc-rail';const bar=document.createElement('span');bar.style.width=(part.share*100)+'%';rail.append(bar);row.append(heading,rail);return row;}));
   get('mobile-budget').hidden=false;get('mobile-annual-cost').textContent=money(r.annualCost)+' zł';
   get('calc-state').textContent='Przeliczono budżet: '+money(r.annualCost)+' zł rocznie.';
  }catch(error){get('calc-error').hidden=false;get('calc-results').hidden=true;get('mobile-budget').hidden=true;}
 }
 form.addEventListener('input',run);form.addEventListener('change',run);form.addEventListener('submit',e=>{e.preventDefault();run();});
 get('calc-example').addEventListener('click',()=>{get('ev-enabled').checked=true;get('heat-enabled').checked=true;run();});
 get('calc-reset').addEventListener('click',()=>{form.reset();if(location.hash.startsWith('#v=')&&history.replaceState)history.replaceState(null,'',location.pathname+location.search);const box=get('share-status');if(box)box.hidden=true;run();});
 const share=CenowattCalculator.share;
 function scenarioState(){const s={};for(const f of share.FIELDS)s[f.id]=n(f.id);for(const t of share.TOGGLES)s[t+'-enabled']=get(t+'-enabled').checked;return s;}
 function applySharedScenario(){
  const hash=location.hash.slice(1);if(!hash.startsWith('v='))return;
  const box=get('share-status');if(!box)return;
  const d=share.decode(hash);box.hidden=false;
  if(!d.ok){box.textContent='Ten link do scenariusza jest niepoprawny lub nieobsługiwany. Pokazujemy przykład początkowy.';return;}
  form.reset();
  for(const [id,v] of Object.entries(d.state)){const el=get(id);if(!el)continue;if(typeof v==='boolean')el.checked=v;else el.value=String(v);}
  box.textContent='Otwarto udostępniony scenariusz'+(d.ignored.length?' (pominięto niepoprawne pola: '+d.ignored.join(', ')+')':'')+'. Możesz zmieniać dane — zmiany widzisz tylko Ty, link nadawcy pozostaje bez zmian.';
 }
 const shareButton=get('share-create');
 if(shareButton)shareButton.addEventListener('click',()=>{
  const feedback=get('share-feedback'),field=get('share-url');
  if(!form.checkValidity()){feedback.textContent='Popraw dane w kalkulatorze, aby utworzyć link.';return;}
  let link;try{link=location.origin+location.pathname+'#'+share.encode(scenarioState());}catch(e){feedback.textContent='Popraw dane w kalkulatorze, aby utworzyć link.';return;}
  field.value=link;get('share-url-wrap').hidden=false;field.select();
  const done=()=>{feedback.textContent='Link skopiowany. Zawiera tylko liczby z kalkulatora, bez danych osobowych.';};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(done,()=>{feedback.textContent='Skopiuj link z pola powyżej.';});else feedback.textContent='Skopiuj link z pola powyżej.';
 });
 window.addEventListener('hashchange',()=>{applySharedScenario();run();});
 applySharedScenario();
 run();
})();
