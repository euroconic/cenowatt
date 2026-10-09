'use strict';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (value) => value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Entire dataset is synthetic, anchored to 2026-10-08 at 15:00 Europe/Warsaw.
const hourly = [.32,.29,.27,.25,.26,.31,.43,.52,.46,.32,.18,.06,-.02,.04,.16,.38,.51,.64,.72,.68,.55,.43,.38,.34];
const stations = {
  warszawa: [
    { name:'Stacja Parkowa', address:'ul. Przykładowa 12', mark:'P', age:2, prices:{Pb95:6.15,Pb98:6.81,ON:6.22,LPG:2.89}},
    { name:'Stacja Miejska', address:'ul. Testowa 28', mark:'M', age:4, prices:{Pb95:6.19,Pb98:6.88,ON:6.29,LPG:2.95}},
    { name:'Stacja Północ', address:'al. Demonstracyjna 4', mark:'N', age:7, prices:{Pb95:6.25,Pb98:6.92,ON:6.35,LPG:2.97}},
    { name:'Stacja Aleja', address:'ul. Modelowa 31', mark:'A', age:12, prices:{Pb95:6.29,Pb98:6.99,ON:6.39,LPG:3.05}},
    { name:'Stacja Przy Trasie', address:'ul. Przykładowa 90', mark:'T', age:38, prices:{Pb95:6.05,Pb98:6.78,ON:6.19,LPG:2.85}}
  ],
  krakow: [
    { name:'Stacja Ogrodowa', address:'ul. Przykładowa 6', mark:'O', age:3, prices:{Pb95:6.09,Pb98:6.79,ON:6.18,LPG:2.87}},
    { name:'Stacja Nad Rzeką', address:'ul. Testowa 17', mark:'R', age:8, prices:{Pb95:6.17,Pb98:6.86,ON:6.25,LPG:2.92}},
    { name:'Stacja Południe', address:'al. Demonstracyjna 42', mark:'S', age:18, prices:{Pb95:6.23,Pb98:6.95,ON:6.31,LPG:2.99}},
    { name:'Stacja Zachodnia', address:'ul. Modelowa 8', mark:'Z', age:31, prices:{Pb95:6.04,Pb98:6.74,ON:6.12,LPG:2.83}}
  ],
  gdansk: [
    { name:'Stacja Portowa', address:'ul. Przykładowa 2', mark:'P', age:5, prices:{Pb95:6.21,Pb98:6.90,ON:6.31,LPG:2.96}},
    { name:'Stacja Bałtycka', address:'ul. Testowa 19', mark:'B', age:11, prices:{Pb95:6.28,Pb98:6.97,ON:6.38,LPG:null}},
    { name:'Stacja Leśna', address:'al. Demonstracyjna 7', mark:'L', age:20, prices:{Pb95:6.34,Pb98:null,ON:6.43,LPG:3.08}}
  ]
};
const cityNames = {warszawa:'Warszawa', krakow:'Kraków', gdansk:'Gdańsk'};
const fuelNames = {Pb95:'Benzyna Pb95', Pb98:'Benzyna Pb98', ON:'Diesel', LPG:'LPG'};
const initial = new URLSearchParams(location.search);
let city = Object.hasOwn(cityNames, initial.get('city')) ? initial.get('city') : 'warszawa';
let fuel = Object.hasOwn(fuelNames, initial.get('fuel')) ? initial.get('fuel') : 'Pb95';
let selectedHour = 15;
let scenario = 'normal';
let day = 'today';

function saveFilters() {
  const url = new URL(location.href);
  url.searchParams.set('city', city);
  url.searchParams.set('fuel', fuel);
  // Preferences only; contact fields never enter URLs or storage.
  history.replaceState(null, '', url);
}

function hourText(hour) { return `${String(hour).padStart(2,'0')}:00–${String(hour+1).padStart(2,'0')}:00`; }
function selectHour(hour) {
  selectedHour = hour;
  $('#selected-hour').textContent = `Wybrana godzina · ${hourText(hour)}`;
  $('#selected-price').textContent = money(hourly[hour]);
  $('#hour-slider').value = hour;
  $('#hour-slider').setAttribute('aria-valuetext', `${hourText(hour)}, ${money(hourly[hour])} złotych za kilowatogodzinę netto`);
  $$('.bar').forEach((bar, i) => {bar.classList.toggle('selected', i === hour);bar.setAttribute('aria-pressed', String(i === hour));});
}
function renderChart() {
  const min = Math.min(...hourly);
  const cheapHour = hourly.indexOf(min);
  $('#day-average').innerHTML = `${money(hourly.reduce((a,b)=>a+b,0)/hourly.length)} <small>zł/kWh</small>`;
  $('#cheapest-time').textContent = `Najtaniej: ${hourText(cheapHour)}`;
  $('#cheapest-description').textContent = 'W tym przykładzie cena samej energii jest ujemna.';
  $('#cheapest-price').textContent = `${money(min)} zł/kWh`;
  $('#price-bars').innerHTML = hourly.map((price, hour) => `<button class="bar ${price===min?'cheap':''} ${price<0?'negative':''}" type="button" data-hour="${hour}" aria-label="${hourText(hour)}, ${money(price)} zł/kWh netto${price===min?', najtańsza godzina':''}" aria-pressed="false" title="${hourText(hour)} · ${money(price)} zł/kWh"><span class="bar-fill" style="height:clamp(3px, calc(${Math.abs(price)/.8*100}% - ${Math.abs(price)/.8*29}px), 145px)"></span></button>`).join('');
  $('#hour-table').innerHTML = '<table><caption>Ceny demonstracyjne · 8 października 2026</caption><thead><tr><th scope="col">Godzina</th><th scope="col">zł/kWh netto</th></tr></thead><tbody>' + hourly.map((price,hour)=>`<tr><th scope="row">${hourText(hour)}</th><td>${money(price)}</td></tr>`).join('') + '</tbody></table>';
  $$('.bar').forEach(bar => {bar.addEventListener('click',()=>selectHour(Number(bar.dataset.hour)));bar.addEventListener('focus',()=>selectHour(Number(bar.dataset.hour)));});
  selectHour(selectedHour);
}
function setDay(value) {
  day = value;
  const today = day === 'today';
  $('#chart-content').hidden = !today;
  $('#chart-empty').hidden = today;
  $('#chart-date').innerHTML = today ? 'Czwartek, 8 października <span>· dzień demo</span>' : 'Piątek, 9 października <span>· dzień demo</span>';
  $$('[data-day]').forEach(button=>{const active=button.dataset.day===day;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
}
function renderFuel() {
  $('#city').value = city;
  $('#fuel-city').textContent = cityNames[city];
  $('#summary-fuel-city').textContent = `${cityNames[city]} · dane demo`;
  $('#summary-fuel-label').textContent = fuelNames[fuel];
  $$('[data-fuel]').forEach(button=>{const active=button.dataset.fuel===fuel;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  const available = scenario === 'normal' ? stations[city].filter(s=>s.prices[fuel] !== null) : [];
  const fresh = available.filter(s=>s.age<=24);
  const mean = fresh.length >= 3 ? fresh.reduce((sum,s)=>sum+s.prices[fuel],0)/fresh.length : null;
  $('#summary-fuel').textContent = mean === null ? '−' : money(mean);
  $('#summary-fuel-meta').textContent = mean === null ? 'Za mało danych do średniej' : `Brutto · średnia z ${fresh.length} stacji`;
  $('#fuel-average').innerHTML = mean===null ? '<small>Brak średniej</small>' : `${money(mean)} <small>zł/l</small>`;
  $('#fuel-sample').textContent = `Liczba stacji: ${fresh.length} · brutto`;
  if (scenario !== 'normal') {
    $('#summary-fuel-meta').textContent = scenario==='error'?'Źródło chwilowo niedostępne':'Brak danych dla tego miasta';
    $('#station-list').innerHTML = `<div class="fuel-empty"><h3>${scenario==='error'?'Nie udało się pobrać cen':'Brak cen dla tego wyboru'}</h3><p>${scenario==='error'?'Nie zastępujemy brakujących cen szacunkami. Wróć do przykładowych danych.':'Zmień miasto lub wróć do przykładowych danych.'}</p><button type="button" class="button button-outline" id="restore-data">Przywróć dane demo</button></div>`;
    $('#restore-data').addEventListener('click',()=>{scenario='normal';$('#demo-state').value='normal';renderFuel();});
    return;
  }
  const visible=available.filter(s=>s.age<=24||$('#show-stale').checked);
  visible.sort((a,b)=> Number(a.age>24)-Number(b.age>24) || ($('#sort').value==='name' ? a.name.localeCompare(b.name,'pl') : a.prices[fuel]-b.prices[fuel]));
  const lowest = fresh.length ? Math.min(...fresh.map(s=>s.prices[fuel])) : null;
  $('#station-list').innerHTML = visible.map(s=>`<article class="station-row"><div class="station-identity"><span class="station-mark" aria-hidden="true">${s.mark}</span><div><strong>${s.name}</strong><span>${s.address}</span></div></div><span class="station-age ${s.age>24?'stale':''}">${s.age>24?'Starsza cena · ':''}${s.age} godz. temu</span><div class="station-price">${money(s.prices[fuel])} <small>zł</small>${s.age<=24&&s.prices[fuel]===lowest?'<span class="best-price">Najniższa w zestawieniu</span>':''}</div></article>`).join('');
}
$('#city').addEventListener('change',event=>{city=event.target.value;renderFuel();saveFilters();});
$$('[data-fuel]').forEach(button=>button.addEventListener('click',()=>{fuel=button.dataset.fuel;renderFuel();saveFilters();}));
$('#show-stale').addEventListener('change',renderFuel);
$('#sort').addEventListener('change',renderFuel);
$('#demo-state').addEventListener('change',event=>{scenario=event.target.value;renderFuel();});
$$('[data-day]').forEach(button=>button.addEventListener('click',()=>setDay(button.dataset.day)));
$('#back-today').addEventListener('click',()=>{setDay('today');$('[data-day="today"]').focus();});
$('#hour-slider').addEventListener('input',event=>selectHour(Number(event.target.value)));
const dialog=$('#pstryk-dialog');
$('#pstryk-info').addEventListener('click',()=>dialog.showModal());
$('#close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
$('#lead-form').addEventListener('submit',event=>{
  event.preventDefault();
  const status=$('#form-status');
  status.hidden=false;
  status.textContent='Gotowe. Scenariusz zgłoszenia został przetestowany. Żadne dane nie zostały zapisane ani wysłane.';
  status.focus();
});
$('#lead-form').addEventListener('input',()=>{$('#form-status').hidden=true;});
window.addEventListener('popstate',()=>{const query=new URLSearchParams(location.search);city=Object.hasOwn(cityNames,query.get('city'))?query.get('city'):'warszawa';fuel=Object.hasOwn(fuelNames,query.get('fuel'))?query.get('fuel'):'Pb95';renderFuel();});
renderChart();
renderFuel();
const navLinks = $$('.header-inner nav a');
let navFramePending = false;
function updateNavigation() {
  let active = '#electricity';
  navLinks.forEach(link => { if ($(link.hash).getBoundingClientRect().top <= 175) active = link.hash; });
  navLinks.forEach(link => {
    const current = link.hash === active;
    link.classList.toggle('nav-active', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  navFramePending = false;
}
window.addEventListener('scroll', () => {
  if (!navFramePending) { navFramePending = true; requestAnimationFrame(updateNavigation); }
}, { passive: true });
updateNavigation();
