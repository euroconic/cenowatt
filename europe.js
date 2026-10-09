'use strict';
const seed = document.querySelector('#price-data');
if (seed) {
  const data=JSON.parse(seed.textContent);
  const labels={petrol95:'Benzyna 95',diesel:'Diesel',lpg:'LPG',electricity:'Prąd dla domu',gas:'Gaz dla domu'};
  const query=new URLSearchParams(location.search);
  let product=Object.hasOwn(labels,query.get('product'))?query.get('product'):'petrol95';
  let selectedCountry=data.countries.some(c=>c.code===query.get('country'))?query.get('country'):'all';
  const get=id=>document.getElementById(id);
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format=(row)=>row.value===null?(row.status.includes('confidential')?'Dane poufne':'Brak danych'):row.value.toLocaleString('pl-PL',{minimumFractionDigits:row.unit==='kWh'?4:2,maximumFractionDigits:row.unit==='kWh'?4:2});
  const fuelDate=data.periods.fuel.split('-').reverse().join('.');
  const energyPeriod=`${data.periods.energy.endsWith('S1')?'I':'II'} półrocze ${data.periods.energy.slice(0,4)}`;
  function render(){
    const energy=product==='electricity'||product==='gas';
    const rows=data.records.filter(r=>r.commodity===product && (selectedCountry==='all'||r.country===selectedCountry));
    const names=Object.fromEntries(data.countries.map(c=>[c.code,c]));
    rows.sort((a,b)=>get('sort-prices').value==='country'?names[a.country].name.localeCompare(names[b.country].name,'pl'):(a.value??Infinity)-(b.value??Infinity)||names[a.country].name.localeCompare(names[b.country].name,'pl'));
    get('country-filter').value=selectedCountry;
    document.querySelectorAll('[data-product]').forEach(button=>{button.classList.toggle('selected',button.dataset.product===product);button.setAttribute('aria-pressed',String(button.dataset.product===product));});
    get('series-note').textContent=`${labels[product]} · ${energy?'gospodarstwa domowe':'średnie krajowe'} · z podatkami`;
    get('period-note').textContent=energy?`${energyPeriod} · €/kWh`:`Obserwacja: ${fuelDate} · €/l`;
    get('unit-label').textContent=energy?'€/kWh':'€/l';
    get('country-rows').innerHTML=rows.map(row=>{
      const c=names[row.country];const flag=row.sourceFlag||'';
      const status=row.value===null?format(row):flag.includes('p')?'Dane wstępne':flag.includes('e')?'Szacunek źródła':'Opublikowane';
      return `<tr><th scope="row"><a class="country-link" href="/cenowatt/kraje/${escape(c.slug)}/"><span class="country-code">${escape(c.code)}</span>${escape(c.name)}</a></th><td class="number ${row.value===null?'missing':''}">${escape(format(row))}</td><td>${energy?energyPeriod:fuelDate}</td><td><span class="data-status">${escape(status)}</span></td><td><a class="source-link" href="${escape(row.sourceUrl)}" target="_blank" rel="noopener noreferrer">${energy?'Eurostat':'Komisja Europejska'} ↗</a></td></tr>`;
    }).join('');
    get('result-count').textContent=`Liczba krajów: ${rows.length} · wartości dostępne: ${rows.filter(r=>r.value!==null).length} · bez bieżącego odświeżania`;
    get('comparison-footnote').textContent=energy?`Źródło: Eurostat. ${product==='electricity'?'Pasmo DC: 2 500–4 999 kWh rocznie.':'Pasmo D2: 20–199 GJ rocznie.'} EUR/kWh, wszystkie podatki i opłaty. Półroczna średnia nie jest dzisiejszą ofertą sprzedawcy. Zachowujemy oznaczenia danych wstępnych, szacunkowych i poufnych.`:'Źródło: Komisja Europejska, Weekly Oil Bulletin. EUR/1000 l przeliczone na EUR/l. Średnie krajowe nie są cenami konkretnych stacji. Zaokrąglenie wyłącznie na ekranie.';
  }
  function save(){const url=new URL(location.href);url.search='';url.searchParams.set('product',product);if(selectedCountry==='all')url.searchParams.delete('country');else url.searchParams.set('country',selectedCountry);history.replaceState(null,'',url);}
  document.querySelectorAll('[data-product]').forEach(button=>button.addEventListener('click',()=>{product=button.dataset.product;render();save();}));
  document.querySelectorAll('[data-nav-product]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();product=link.dataset.navProduct;render();save();location.hash='porownaj';}));
  get('country-filter').addEventListener('change',event=>{selectedCountry=event.target.value;render();save();});
  get('sort-prices').addEventListener('change',render);
  window.addEventListener('popstate',()=>{const params=new URLSearchParams(location.search);product=Object.hasOwn(labels,params.get('product'))?params.get('product'):'petrol95';selectedCountry=data.countries.some(c=>c.code===params.get('country'))?params.get('country'):'all';render();});
  get('result-count').setAttribute('role','status');
  render();
}
