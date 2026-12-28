/* Transparent annual electricity budget. All defaults in UI are examples. */
(function(root){
  'use strict';
  function valid(value,min,max,name){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new RangeError(name);return value;}
  function calculate(p){
    const base=valid(p.baseKwh,0,100000,'baseKwh');
    const rate=valid(p.energyRate,0,20,'energyRate')+valid(p.distributionRate,0,20,'distributionRate');
    const fixed=valid(p.fixedMonthly,0,10000,'fixedMonthly')*12;
    const parts=[{id:'base',name:'Pozostałe zużycie domu',kwh:base}];
    if(p.ev.enabled){
      const km=valid(p.ev.km,0,200000,'ev.km'),use=valid(p.ev.kwh100,1,100,'ev.kwh100'),efficiency=valid(p.ev.efficiency,1,100,'ev.efficiency')/100,share=valid(p.ev.homeShare,0,100,'ev.homeShare')/100;
      parts.push({id:'ev',name:'Ładowanie EV w domu',kwh:km/100*use/efficiency*share});
    }
    if(p.heat.enabled){
      parts.push({id:'heat',name:'Pompa ciepła',kwh:valid(p.heat.thermalKwh,0,150000,'heat.thermalKwh')/valid(p.heat.scop,1,8,'heat.scop')+valid(p.heat.extraKwh,0,30000,'heat.extraKwh')});
    }
    for(const a of p.appliances){if(a.enabled)parts.push({id:a.id,name:a.name,kwh:valid(a.kwh,0,100000,'appliance.kwh')});}
    const annualKwh=parts.reduce((n,r)=>n+r.kwh,0);
    parts.forEach(r=>{r.cost=r.kwh*rate;r.share=annualKwh?r.kwh/annualKwh:0;});
    const variableCost=annualKwh*rate,annualCost=variableCost+fixed;
    return {annualKwh,annualCost,monthlyAverage:annualCost/12,variableRate:rate,variableCost,fixedCost:fixed,parts,lowerRateCost:variableCost*.8+fixed,higherRateCost:variableCost*1.2+fixed,extraKwh:annualKwh-base};
  }

  /* Optional scenario sharing. Only calculator numbers and device toggles; no personal data.
     Format (URL fragment, never sent to the server): v=1&b=..&er=..&dr=..&fm=..&ev=km,use,eff,home&hp=demand,scop,extra&dryer=kwh... */
  const SHARE_VERSION='1',SHARE_MAX_LENGTH=600;
  const SHARE_SCALARS=[['b','base-kwh',0,100000],['er','energy-rate',0,20],['dr','distribution-rate',0,20],['fm','fixed-monthly',0,10000]];
  const SHARE_GROUPS=[['ev','ev',[['ev-km',0,200000],['ev-use',1,100],['ev-efficiency',1,100],['ev-home',0,100]]],['hp','heat',[['heat-demand',0,150000],['heat-scop',1,8],['heat-extra',0,30000]]]];
  const SHARE_APPLIANCES=['dryer','ac','boiler','sauna','other'];
  SHARE_APPLIANCES.forEach(id=>SHARE_GROUPS.push([id,id,[[id+'-kwh',0,100000]]]));
  const SHARE_FIELDS=SHARE_SCALARS.map(([,id,min,max])=>({id,min,max})).concat(...SHARE_GROUPS.map(([,,fields])=>fields.map(([id,min,max])=>({id,min,max}))));
  const SHARE_TOGGLES=SHARE_GROUPS.map(g=>g[1]);
  function inRange(v,min,max){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;}
  function fmt(v){return String(Math.round(v*10000)/10000);}
  function parseNumber(text,min,max){if(typeof text!=='string'||!/^\d{1,6}(\.\d{1,4})?$/.test(text))return null;const v=Number(text);return inRange(v,min,max)?v:null;}
  function encodeScenario(state){
    const parts=['v='+SHARE_VERSION];
    for(const [key,id,min,max] of SHARE_SCALARS){const v=state[id];if(!inRange(v,min,max))throw new RangeError(id);parts.push(key+'='+fmt(v));}
    for(const [key,toggle,fields] of SHARE_GROUPS){
      if(!state[toggle+'-enabled'])continue;
      parts.push(key+'='+fields.map(([id,min,max])=>{const v=state[id];if(!inRange(v,min,max))throw new RangeError(id);return fmt(v);}).join(','));
    }
    return parts.join('&');
  }
  function decodeScenario(text){
    const fail={ok:false,state:{},ignored:[]};
    if(typeof text!=='string')return fail;
    text=text.replace(/^#/,'');
    if(!text||text.length>SHARE_MAX_LENGTH)return fail;
    const pairs=new Map();
    for(const chunk of text.split('&')){const i=chunk.indexOf('=');if(i<1)continue;const k=chunk.slice(0,i),v=chunk.slice(i+1);if(!pairs.has(k))pairs.set(k,v);}
    if(pairs.get('v')!==SHARE_VERSION)return fail;
    const state={},ignored=[];
    for(const [key,id,min,max] of SHARE_SCALARS){if(!pairs.has(key))continue;const v=parseNumber(pairs.get(key),min,max);if(v===null)ignored.push(key);else state[id]=v;}
    for(const [key,toggle,fields] of SHARE_GROUPS){
      if(!pairs.has(key)){state[toggle+'-enabled']=false;continue;}
      const raw=pairs.get(key).split(',');
      const values=raw.length===fields.length?fields.map(([,min,max],i)=>parseNumber(raw[i],min,max)):null;
      if(!values||values.some(v=>v===null)){ignored.push(key);state[toggle+'-enabled']=false;continue;}
      state[toggle+'-enabled']=true;fields.forEach(([id],i)=>{state[id]=values[i];});
    }
    const known=new Set(['v',...SHARE_SCALARS.map(s=>s[0]),...SHARE_GROUPS.map(g=>g[0])]);
    for(const k of pairs.keys())if(!known.has(k))ignored.push(k);
    return {ok:true,state,ignored};
  }
  const share={VERSION:SHARE_VERSION,FIELDS:SHARE_FIELDS,TOGGLES:SHARE_TOGGLES,encode:encodeScenario,decode:decodeScenario};
  if(typeof module!=='undefined'&&module.exports)module.exports={calculate,share};else root.CenowattCalculator={calculate,share};
})(typeof globalThis!=='undefined'?globalThis:this);
