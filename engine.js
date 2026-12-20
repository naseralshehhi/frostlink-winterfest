/* FrostLink: deterministic, dependency-free planning logic. */
(function (root) {
  'use strict';
  const KEY = 'frostlink.plan.v1';
  const DEFAULT = Object.freeze({people:2,days:3,water:0,food:0,pets:false,access:false,vehicle:false,checked:[],meeting:'',contact:'',schedule:'',warmth:'',checkStatus:'Safe',nextCheck:''});
  const KIT = [
    {id:'water',category:'Supplies',title:'Drinking water target met',detail:'Use the calculator to check your stored water.',inventory:'water'},
    {id:'food',category:'Supplies',title:'Shelf-stable meals target met',detail:'Include food that does not require heating.',inventory:'food'},
    {id:'light',category:'Supplies',title:'Flashlight and spare batteries',detail:'Prefer battery-powered lighting to candles.'},
    {id:'firstaid',category:'Supplies',title:'First-aid kit and essential personal supplies',detail:'Include essentials appropriate to your household.'},
    {id:'layers',category:'Warmth & shelter',title:'Warm layers and blankets',detail:'Prepare dry clothing and blankets for household members.'},
    {id:'heat',category:'Warmth & shelter',title:'Safe backup warmth plan',detail:'Never heat a home using a cooking oven or stove.'},
    {id:'alarms',category:'Warmth & shelter',title:'Working smoke and carbon monoxide alarms',detail:'Check that alarms have appropriate battery backup.'},
    {id:'radio',category:'Communication',title:'Battery-powered radio',detail:'Keep a way to receive official updates when online access fails.'},
    {id:'charge',category:'Communication',title:'Charged phone and power bank',detail:'Check capacity, cables and charging arrangements.'},
    {id:'paper',category:'Communication',title:'Printed or downloaded household plan',detail:'Keep a paper copy in case devices lose power.'},
    {id:'pets',category:'Additional needs',title:'Pet supplies and safe shelter arrangements',detail:'Allow for pet food, water and transport.',when:'pets'},
    {id:'access',category:'Additional needs',title:'Provider-approved backup plan',detail:'Confirm backup arrangements for power-dependent or accessibility needs.',when:'access'},
    {id:'vehicle',category:'Additional needs',title:'Winter vehicle emergency kit',detail:'Prepare a flashlight, blankets and supplies before travel.',when:'vehicle'}
  ];
  const textField = (v,n=120) => typeof v === 'string' ? v.slice(0,n) : '';
  const number = (v, fallback, min, max, integer=false) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
    return Math.max(min, Math.min(max, integer ? Math.floor(v) : Math.round(v*10)/10));
  };
  function normalize(raw) {
    const p = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {people:number(p.people,2,1,30,true),days:number(p.days,3,1,30,true),water:number(p.water,0,0,10000),food:number(p.food,0,0,10000,true),
      pets:p.pets===true,access:p.access===true,vehicle:p.vehicle===true,
      checked:Array.isArray(p.checked)?[...new Set(p.checked.filter(v=>KIT.some(k=>k.id===v&&!k.inventory)))]:[],
      meeting:textField(p.meeting),contact:textField(p.contact),schedule:textField(p.schedule),warmth:textField(p.warmth),
      checkStatus:['Safe','Need supplies','Still checking in'].includes(p.checkStatus)?p.checkStatus:'Safe',nextCheck:textField(p.nextCheck,80)};
  }
  function getPlan(raw) {
    const p=normalize(raw), waterTarget=Math.round(p.people*p.days*3.8*10)/10, foodTarget=p.people*p.days*3;
    const waterGap=Math.max(0,Math.round((waterTarget-p.water)*10)/10), foodGap=Math.max(0,foodTarget-p.food);
    const active=KIT.filter(k=>!k.when||p[k.when]).map(k=>({...k,done:k.inventory==='water'?waterGap===0:k.inventory==='food'?foodGap===0:p.checked.includes(k.id)}));
    const completed=active.filter(k=>k.done).length;
    const steps=[];
    if(waterGap>0)steps.push({icon:'≈',title:'Close the water gap',detail:'Add '+waterGap.toLocaleString('en-US')+' L to meet your planning target.',page:'supplies'});
    if(foodGap>0)steps.push({icon:'▤',title:'Close the meal gap',detail:'Add '+foodGap+' meal servings to meet your planning target.',page:'supplies'});
    if(!p.meeting.trim()||!p.contact.trim()||!p.schedule.trim()||!p.warmth.trim())steps.push({icon:'⌂',title:'Complete your family plan',detail:'Agree on contact, meeting, check-in and warmth arrangements.',page:'plan'});
    if(active.some(k=>!k.done&&!k.inventory))steps.push({icon:'✓',title:'Review remaining kit items',detail:active.filter(k=>!k.done&&!k.inventory).length+' essentials still to review.',page:'supplies'});
    if(!steps.length)steps.push({icon:'✓',title:'Your planning checklist is complete',detail:'Review official guidance and practice a scenario. Completion is not a safety guarantee.',page:'drill'});
    return {p,waterTarget,foodTarget,waterGap,foodGap,waterDays:p.water/(p.people*3.8),foodDays:p.food/(p.people*3),active,completed,percent:Math.round(100*completed/active.length),steps};
  }
  function message(raw) {
    const p=normalize(raw);
    return 'Winter check-in — '+p.checkStatus+'.'+(p.nextCheck.trim()?' Next check-in: '+p.nextCheck.trim()+'.':'')+' I will follow local official guidance and contact emergency services if needed.';
  }
  function exportPlan(raw) {
    const g=getPlan(raw),p=g.p;
    return ['FROSTLINK — PRIVATE HOUSEHOLD WINTER PLAN','Generated locally. Planning tool, not emergency dispatch or a safety guarantee.','',
      'Household: '+p.people+' people | '+p.days+' planning days',
      'Water: '+p.water+' L stored / '+g.waterTarget+' L target | gap '+g.waterGap+' L',
      'Meals: '+p.food+' servings / '+g.foodTarget+' target | gap '+g.foodGap+' servings',
      'Planning assumptions: 3.8 L per person per day; 3 meal servings per person per day (not dietary advice). Adjust for individual needs and pets.',
      '', 'CHECKLIST ('+g.completed+'/'+g.active.length+')', ...g.active.map(k=>(k.done?'[x] ':'[ ] ')+k.title),
      '', 'FAMILY ARRANGEMENTS','Meeting place: '+(p.meeting.trim()||'Not set'),'Contact arrangement: '+(p.contact.trim()||'Not set'),'Check-in schedule: '+(p.schedule.trim()||'Not set'),'Backup warmth: '+(p.warmth.trim()||'Not set'),'','CHECK-IN DRAFT (not sent)',message(p),'','SAFETY','Follow official alerts. For immediate danger, contact your local emergency services. Never use a cooking stove or oven to heat your home. Generators belong outdoors, at least 20 feet from building openings.','https://www.ready.gov/winter-weather','https://www.ready.gov/kit','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/power-outage.html','Keep a printed copy and protect the information you enter.'].join('\n');
  }
  const scenarios=[
    {id:'outage',icon:'⚡',name:'Power outage',description:'Loss of electricity and heating during extreme cold.',questions:[
      {prompt:'The power goes out. Your home is getting colder. What is the safest planning response?',choices:['Use the cooking oven to heat the room.','Use existing safe warmth arrangements and official guidance; avoid indoor combustion.','Run a portable generator inside the garage.'],correct:1,explanation:'Cooking appliances and indoor generators can cause carbon monoxide poisoning. Follow official guidance and your prearranged safe warmth plan.'},
      {prompt:'Your phone battery is running low and internet service is intermittent. What helps?',choices:['Keep refreshing video feeds.','Assume no official updates are available.','Use a charged power bank and a battery radio for official updates.'],correct:2,explanation:'Backup power and a battery-operated radio help you receive official updates when the internet is unreliable.'},
      {prompt:'A household member depends on an electrically powered medical device. What should be arranged before the storm?',choices:['A provider-approved backup power and evacuation plan.','A universal backup method from a social media post.','Wait until the device stops working.'],correct:0,explanation:'Plan with a qualified provider before the outage. In immediate danger, contact emergency services.'}]},
    {id:'snow',icon:'❄',name:'Severe snowstorm',description:'Official warnings, disrupted roads and supplies.',questions:[
      {prompt:'A local official warning advises avoiding travel. Your supplies are ready. What should you do?',choices:['Follow official instructions and avoid unnecessary travel.','Drive out immediately to look at the snow.','Ignore the warning because your vehicle has winter tyres.'],correct:0,explanation:'Official local instructions reflect conditions and hazards. Avoid unnecessary travel during severe winter weather.'},
      {prompt:'You would normally meet family at an outdoor spot, but travel is unsafe. What should you do?',choices:['Insist on reaching the original spot regardless.','Follow a safe agreed check-in arrangement and official instructions.','Share everyone’s private addresses on a public feed.'],correct:1,explanation:'Flexible check-ins and private communication can preserve coordination without unnecessary travel or exposing personal details.'},
      {prompt:'Before the storm, you find your water and meal inventory is below your target. What is the best next step?',choices:['Mark every item complete anyway.','Assume delivery will be available during the storm.','Review the gaps and prepare appropriate supplies while it is safe.'],correct:2,explanation:'Use the planning calculator to identify gaps ahead of time and adapt supplies to your actual household needs.'}]},
    {id:'connection',icon:'◈',name:'Communication loss',description:'Mobile data becomes unavailable during a storm.',questions:[
      {prompt:'The internet stops working. Which preparation is helpful?',choices:['Depend only on a cloud-only document.','Keep a paper copy and local copy of the plan.','Assume the app will dispatch emergency help.'],correct:1,explanation:'Local and printed copies remain useful without an internet connection; no app can guarantee emergency contact.'},
      {prompt:'You want to check in with family. FrostLink creates a short message. What happens next?',choices:['The message automatically reaches emergency services.','The app broadcasts it to the entire community.','You must send it yourself through an available trusted channel.'],correct:2,explanation:'The check-in composer only drafts text; it never sends a message or alerts a responder.'},
      {prompt:'Someone is in immediate danger. What should you prioritize?',choices:['Contact local emergency services through an available channel.','Complete the app’s preparedness checklist first.','Keep repeating this practice exercise.'],correct:0,explanation:'FrostLink is an educational planning tool, not emergency dispatch. Immediate danger requires local emergency assistance.'}]}
  ];
  const api={KEY,DEFAULT,KIT,normalize,getPlan,message,exportPlan,scenarios};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.FrostEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
