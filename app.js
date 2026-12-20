'use strict';
const E=FrostEngine, $=id=>document.getElementById(id);
let state, storageOK=true;
try{state=E.normalize(JSON.parse(localStorage.getItem(E.KEY)||'null'));localStorage.setItem(E.KEY,JSON.stringify(state));}
catch{state=E.normalize(null);storageOK=false;}
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
function save(){try{localStorage.setItem(E.KEY,JSON.stringify(state));storageOK=true;}catch{if(storageOK)toast('Local saving unavailable. Export your plan before closing.');storageOK=false;}updateOfflineLabel();}
const inputIds=['people','days','water','food','pets','access','vehicle','meeting','contact','schedule','warmth','checkStatus','nextCheck'];
const numeric=new Set(['people','days','water','food']);
function syncFields(){for(const id of inputIds){const el=$(id);if(el.type==='checkbox')el.checked=state[id];else el.value=state[id];}}
function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
function setBar(id,ratio){$(id).style.width=Math.max(0,Math.min(100,100*ratio))+'%';}
function decimal(n){return Number(n.toFixed(1)).toLocaleString('en-US');}
function render(){
  const g=E.getPlan(state);
  $('overview-context').textContent=state.people+' '+(state.people===1?'person':'people')+' · '+state.days+'-day plan';
  $('metric-check').textContent=g.percent+'%';setBar('check-bar',g.percent/100);$('check-detail').textContent=g.completed+' of '+g.active.length+' items ready';
  function metric(id,n){const el=$(id);el.replaceChildren(document.createTextNode(decimal(n)+' '),node('em','','days'))}
  metric('water-metric',g.waterDays);metric('food-metric',g.foodDays);setBar('water-bar',g.waterDays/state.days);setBar('food-bar',g.foodDays/state.days);
  $('water-detail').textContent=g.waterGap?decimal(g.waterGap)+' L still needed':'Planning target met';
  $('food-detail').textContent=g.foodGap?g.foodGap+' servings still needed':'Planning target met';
  $('next-steps').replaceChildren(...g.steps.map(s=>{const row=node('div','next-row'),desc=node('div'),b=node('button','secondary','Review');b.type='button';b.dataset.go=s.page;desc.append(node('b','',s.title),node('p','',s.detail));row.append(node('div','mini-icon',s.icon),desc,b);return row;}));
  function summaryRow(title,value){let r=node('div','summary-line');r.append(node('span','',title),node('b','',value));return r}
  $('supply-summary').replaceChildren(summaryRow('Water target',decimal(g.waterTarget)+' L'),summaryRow('Water still needed',decimal(g.waterGap)+' L'),summaryRow('Meal target',g.foodTarget+' servings'),summaryRow('Meals still needed',g.foodGap+' servings'));
  $('kit-count').textContent=g.completed+' / '+g.active.length+' READY';
  const existingFocus=document.activeElement?.dataset?.kitId;
  const groups=[...new Set(g.active.map(k=>k.category))];
  $('kit').replaceChildren(...groups.map(category=>{
    const group=node('div','kit-category');group.append(node('h3','',category));
    for(const k of g.active.filter(k=>k.category===category)){
      const label=node('label','checkrow'),check=node('input'),desc=node('span');check.type='checkbox';check.checked=k.done;check.dataset.kitId=k.id;check.disabled=!!k.inventory;
      desc.append(node('b','',k.title),node('small','',k.detail+(k.inventory?' Calculated automatically.':'')));label.append(check,desc);group.append(label);
      if(!k.inventory)check.addEventListener('change',()=>{state.checked=check.checked?[...new Set([...state.checked,k.id])]:state.checked.filter(id=>id!==k.id);save();render();});
    }return group;
  }));
  if(existingFocus){const match=[...$('kit').querySelectorAll('input')].find(x=>x.dataset.kitId===existingFocus);if(match)match.focus({preventScroll:true});}
  $('check-message').textContent=E.message(state);
}
for(const id of inputIds){const el=$(id);el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'?'change':'input',()=>{
  if(numeric.has(id)){if(el.value===''||!el.validity.valid)return;state=E.normalize({...state,[id]:Number(el.value)});}
  else state=E.normalize({...state,[id]:el.type==='checkbox'?el.checked:el.value});
  save();render();
});if(numeric.has(id))el.addEventListener('blur',()=>{el.value=state[id]});}
const pages={overview:'Overview',supplies:'Supply planner',plan:'Family plan',drill:'Storm drill',guide:'Safety guide'};
function showPage(){const id=location.hash.slice(1),name=Object.hasOwn(pages,id)?id:'overview';
  for(const key of Object.keys(pages))$(key).hidden=key!==name;
  for(const link of document.querySelectorAll('[data-page]')){if(link.dataset.page===name)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
  $('crumb').textContent=pages[name];document.title='FrostLink · '+pages[name];window.scrollTo(0,0);
}
document.addEventListener('click',ev=>{const target=ev.target.closest('[data-go]');if(target){location.hash=target.dataset.go;$('main').focus({preventScroll:true});}});
window.addEventListener('hashchange',showPage);
function downloadPlan(){const blob=new Blob([E.exportPlan(state)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='FrostLink-household-plan.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Plan download requested. Keep a printed copy, too.');}
$('export-top').addEventListener('click',downloadPlan);$('export-plan').addEventListener('click',downloadPlan);
$('copy-message').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(E.message(state));toast('Check-in draft copied. Send it yourself.');}catch{const range=document.createRange();range.selectNodeContents($('check-message'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);toast('Text selected. Copy it manually.');}});
$('reset').addEventListener('click',()=>{if(confirm('Clear the saved plan and all checklist progress on this device?')){state=E.normalize(null);save();syncFields();render();toast('Local plan cleared.');}});
let scenario=0,question=0,answer=null,score=0,finished=false;
function renderDrill(){
  const s=E.scenarios[scenario];
  $('scenario-options').replaceChildren(...E.scenarios.map((sc,i)=>{const b=node('button','scenario-option'+(i===scenario?' selected':''));b.type='button';b.setAttribute('aria-pressed',String(i===scenario));b.append(node('b','',sc.icon+'  '+sc.name),node('small','',sc.description));b.addEventListener('click',()=>{scenario=i;question=0;answer=null;score=0;finished=false;renderDrill();});return b;}));
  const panel=$('drill-panel');
  if(finished){let restart=node('button','primary','Try again');restart.addEventListener('click',()=>{question=0;answer=null;score=0;finished=false;renderDrill();});panel.replaceChildren(node('p','drill-step','EXERCISE COMPLETE'),node('h2','drill-prompt',score+' of '+s.questions.length+' safer choices'),node('p','','This score is educational, not a real-world readiness or medical assessment. Review your supplies and family plan, and follow official guidance.'),node('div','feedback',score===s.questions.length?'You identified the safer response in each situation.':'Review the explanations and practice again.'),restart);return;}
  const q=s.questions[question],choices=node('div','choices');
  for(const [i,c] of q.choices.entries()){let cls='choice';if(answer!==null&&i===q.correct)cls+=' correct';if(answer===i&&i!==q.correct)cls+=' incorrect';const b=node('button',cls,(answer!==null&&i===q.correct?'✓ ':answer===i?'Your choice: ':'')+c);b.type='button';b.disabled=answer!==null;b.addEventListener('click',()=>{if(answer!==null)return;answer=i;if(i===q.correct)score++;renderDrill();});choices.append(b);}
  panel.replaceChildren(node('p','drill-step',s.name+' · Decision '+(question+1)+' of '+s.questions.length),node('h2','drill-prompt',q.prompt),choices);
  if(answer!==null){let next=node('button','primary',question===s.questions.length-1?'See result':'Next decision');next.type='button';next.addEventListener('click',()=>{if(question===s.questions.length-1)finished=true;else{question++;answer=null;}renderDrill();});panel.append(node('div','feedback',(answer===q.correct?'Safer choice. ':'A safer choice is shown above. ')+q.explanation),next);next.focus({preventScroll:true});}
}
let offlineReady=false;
function updateOfflineLabel(){
  $('offline-dot').classList.toggle('ready',offlineReady&&storageOK);
  $('offline-status').textContent=offlineReady?'Offline files ready':'Offline cache not confirmed';
  $('offline-detail').textContent=storageOK?'Plan stored on this device':'Local saving unavailable';
}
function updateConnection(){$('network').textContent=navigator.onLine?'Connection available':'Offline mode';$('network').classList.toggle('disconnected',!navigator.onLine);}
window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
syncFields();render();showPage();renderDrill();updateConnection();updateOfflineLabel();
if('serviceWorker'in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;updateOfflineLabel();}).catch(()=>updateOfflineLabel());
}
