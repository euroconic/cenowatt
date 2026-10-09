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
  if(typeof module!=='undefined'&&module.exports)module.exports={calculate};else root.CenowattCalculator={calculate};
})(typeof globalThis!=='undefined'?globalThis:this);
