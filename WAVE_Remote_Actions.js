(() => {
'use strict';
const actions = new Map(), catalogue = [];
const stage = () => document.getElementById('stage');
const click = selector => {
  const el = document.querySelector(selector);
  if (!el) throw Error('Control unavailable: '+selector);
  el.click();
};
function add(chapter, section, id, label, effect, run) {
  if(actions.has(id)) throw Error('Duplicate '+id);
  catalogue.push({chapter,section,id,label,effect});
  actions.set(id,run);
}
function go(i, tab, mode) {
  const group=tabGroups[i];
  if(!started) start(i);
  const changed=index!==i || (tab!==undefined && tabs[group]!==tab) || (mode!==undefined && demoMode!==mode);
  cancelSlideTransition();
  $('screen-modal').hidden=true;
  $('menu').hidden=true;
  document.querySelector('#remote-detail')?.remove();
  if(changed) {
    index=i;
    if(tab!==undefined) tabs[group]=tab;
    demoMode=mode??-1;
    render(true);
  }
}
function detail(title, text) {
  document.querySelector('#remote-detail')?.remove();
  const d=document.createElement('dialog');
  d.id='remote-detail';
  d.style.cssText='max-width:min(640px,85vw);border:1px solid #78c9c4;border-radius:16px;padding:28px;color:#102c3c;background:#f4fbfa';
  const h=document.createElement('h2'), p=document.createElement('p'), b=document.createElement('button');
  h.textContent=title;p.textContent=text;p.style.whiteSpace='pre-line';b.textContent='Back';
  b.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(h,p,b);document.body.append(d);d.showModal();
}
function group(i, labels, key, mode=false) {
  labels.forEach((name,n)=>add(slides[i].part,slides[i].title,key+'.'+n,name,'Open '+name,()=>go(i,mode?undefined:n,mode?n:undefined)));
}
slides.forEach((s,i)=>add(s.part,s.title,'slide.'+i,s.title,'Open presentation position '+i,()=>{
  go(i,tabGroups[i]==='closing'?i-21:tabGroups[i]?0:undefined,i===13?-1:undefined);
  closeResearchEvidence(false);
}));
const global=(id,name,run)=>add(0,'Presentation',id,name,name,run);
global('home','Home',()=>{document.querySelector('#remote-detail')?.remove();$('screen-modal').hidden=true;click('#home')});
global('previous','Previous',()=>started?move(-1):start());
global('next','Next',()=>started?move(1):start());
global('up','Previous child',()=>moveChild(-1));global('down','Next child',()=>moveChild(1));
global('chapters','Chapters',()=>{if(!started)start();click('#menu-toggle')});
global('fullscreen','Fullscreen',()=>{if(window.chrome?.webview) chrome.webview.postMessage({type:'host-fullscreen'});else document.body.classList.toggle('presentation-fullscreen')});
global('close','Back to slide',()=>{document.querySelector('#remote-detail')?.remove();closeResearchEvidence();$('screen-modal').hidden=true;$('menu').hidden=true});
global('reveal','Reveal all',()=>revealAll());
[0,1].forEach(n=>add(1,'Questions','question.'+n,'Question '+(n+1),'Reveal and focus question',()=>{go(1);setIntro(true);stage().querySelectorAll('.split-question')[n]?.scrollIntoView({block:'nearest'})}));
add(1,'Questions','questions.show','Reveal questions','Open both questions',()=>{go(1);setIntro(true)});
add(1,'Questions','wave.show','Reveal WAVE','Open the WAVE product reveal',()=>go(8));
const film=(id,label,fn)=>add(2,'Official film','film.'+id,label,label,async()=>{go(12);await fn(stage().querySelector('video'))});
film('play','Play',v=>v.play());film('pause','Pause',v=>v.pause());film('mute','Toggle mute',v=>v.muted=!v.muted);
for(const seconds of [-10,10])film('seek'+seconds,'Seek '+seconds+' seconds',v=>v.currentTime=Math.min(v.duration||Infinity,Math.max(0,v.currentTime+seconds)));
for(const [id,label] of WaveQuality.options)add(2,'Video quality','quality.'+id,label,'Change film resolution',()=>{if(index===12)WaveQuality.select(id)});
film('continue','Continue to demonstration',()=>go(9));
group(13,demoNames,'demo',true);
demoNames.forEach((name,n)=>{
  const a=(id,label,fn)=>add(3,name,'demo.'+n+'.'+id,label,label,()=>{go(13,undefined,n);return fn()});
  a('prev','Previous screen',()=>stepDemoFrames(-1));a('next','Next screen',()=>stepDemoFrames(1));a('loop','Play / pause sequence',()=>click('[data-loop-toggle]'));a('import','Import app screens',()=>click('#screen-import'));a('apply','Close import dialog',()=>click('#import-close'));
  demoRoles[n].forEach((role,r)=>v54Screens(n,r).forEach((page,j)=>a('frame.'+r+'.'+j,role+' · '+page.title,()=>{
    const frames=[...stage().querySelectorAll('[data-frame]')], pages=[...frames[r].querySelectorAll('.v54-page')];
    if(!pages[j])throw Error('This screen was replaced by imported captures');
    demoPaused=true;stage().querySelector('[data-loop-toggle]').textContent='Play';
    pages.forEach((p,k)=>{p.classList.toggle('current',j===k);p.setAttribute('aria-hidden',String(j!==k))});
    frames[r].nextElementSibling.nextElementSibling.textContent=pages[j].dataset.title+' · '+(j+1)+' / '+pages.length;
  })));
});
group(14,tech.map(x=>x.t),'tech');group(16,['Market','Competitive Advantage','Revenue'],'market');group(17,comp.map(x=>x.t),'comp');group(18,finance.map(x=>x.t),'finance');
Object.entries(evidenceAssetsByKind).forEach(([kind,assets])=>{
  const open=(position,force=false)=>{
    go(15);const trigger=stage().querySelector('[data-evidence-kind="'+kind+'"]');
    if(evidenceTrigger!==trigger||force){closeResearchEvidence(false);openResearchEvidence(trigger,position)}
  };
  const a=(id,label,fn)=>add(5,kind,'gallery.'+kind+'.'+id,label,label,fn);
  a('open','Open '+kind,()=>open());assets.forEach((item,j)=>a('image.'+j,item.title,()=>open(j,true)));
  for(const action of ['prev','next','pause','close'])a(action,{prev:'Previous image',next:'Next image',pause:'Pause / resume',close:'Back'}[action],()=>{open();click('[data-research-action="'+action+'"]')});
});
add(5,'Overview','previews','Pause / resume previews','Toggle card loops',()=>{go(15);closeResearchEvidence(false);click('.research-preview-toggle')});
metricNames.forEach((name,i)=>['select','increase','decrease'].forEach(command=>add(6,'Forecast · '+name,'metric.'+i+'.'+command,command+' '+name,'Use the existing forecast slider',()=>{
  go(18,1);const el=stage().querySelector('[data-pillar="'+i+'"]');el.click();
  if(command!=='select')el.dispatchEvent(new KeyboardEvent('keydown',{key:command==='increase'?'ArrowUp':'ArrowDown',bubbles:true}));
})));
add(6,'Financial forecast','finance.reset','Reset Year 1','Restore the base forecast',()=>{go(18,1);click('[data-model-reset]')});
group(19,p07Titles,'risk');
[p07Risks,p07Strategies,p07Road].forEach((items,t)=>items.forEach((v,i)=>add(7,p07Titles[t],'risk.'+t+'.'+i,v.slice(0,t===2?2:1).join(' · '),'Select item in '+p07Titles[t],()=>{go(19,t);click('[data-p07-choice="'+i+'"]')})));
RISKS.forEach((risk,i)=>['a','b'].forEach(k=>add(7,risk.title,'option.'+i+'.'+k,'Option '+k.toUpperCase()+' · '+risk[k][0],'Show original risk response',()=>{go(19,0);click('[data-p07-choice="'+i+'"]');detail(risk[k][0],risk[k].slice(1).join('\n\n'))})));
teamProfiles.forEach((m,i)=>add(8,'Team members','member.'+i,m.name,'Show member responsibilities',()=>{go(20);detail(m.name,[m.module+' · '+m.role,m.task,m.summary,...m.details.map(d=>d.join(' · '))].join('\n\n'))}));

// Build stable focus targets from the actual slide templates, including static panels.
const sectionSelector='h3,h4,.v37-layer b,.inv-card b,.real-layer b,.architecture-diagram [aria-label],.mn-stat small,.source a,.inv-road b,.inv-alloc b,.v51-usp-card b';
const originalIndex=index, originalTabs={...tabs};
try {
  slides.forEach((slide,i)=>{
    const g=tabGroups[i];
    const count=({tech:tech.length,market:market.length,comp:comp.length,finance:finance.length,risk:3})[g]||1;
    if([13,15,19,20].includes(i))return;
    for(let t=0;t<count;t++){
      index=i;if(g)tabs[g]=g==='closing'?i-21:t;
      const template=document.createElement('template');template.innerHTML=pitchMarkup(i,slide.render());
      const nodes=[...template.content.querySelectorAll(sectionSelector)];
      nodes.forEach((node,k)=>{
        const title=(node.textContent.trim()||node.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,100);
        if(!title)return;
        const id='section.'+i+'.'+t+'.'+k;
        add(slide.part,slide.title+(count>1?' · '+(t+1):''),id,title,'Focus '+title,()=>{
          go(i,g==='closing'?i-21:g?t:undefined);
          const el=stage().querySelectorAll(sectionSelector)[k];
          if(!el)throw Error('Section unavailable');
          el.id='wave-'+id;el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});el.style.outline='2px solid #008e83';el.addEventListener('blur',()=>el.style.removeProperty('outline'),{once:true});
        });
      });
    }
  });
} finally {index=originalIndex;Object.assign(tabs,originalTabs)}
const manifest={type:'manifest',version:1,chapters:['Presentation',...chapters],actions:catalogue};
function controls(){
 if(!started)return ['fullscreen'];
 if(document.querySelector('#remote-detail')||!$('screen-modal').hidden)return ['close'];
 if(!$('menu').hidden)return ['close',...navGroups.map(g=>'slide.'+g.ids[0])];
 const gallery=evidenceTrigger?.dataset.evidenceKind;
 if(gallery)return catalogue.map(a=>a.id).filter(id=>id.startsWith('gallery.'+gallery+'.')&&!id.endsWith('.open'));
 const out=[];
 const tab=tabs[tabGroups[index]]??0;
 for(const {id} of catalogue){
  const [key,n,k]=id.split('.');
  if(key==='section'&&+n===index&&+k===(index>=21?0:tab))out.push(id);
  if(index===1&&['question','questions','wave'].includes(key))out.push(id);
  if(index===12&&key==='quality'&&WaveQuality.enabled())out.push(id);
  if(index===12&&key==='film'&&n!== (stage().querySelector('video')?.paused?'pause':'play'))out.push(id);
  if(index===13&&key==='demo'&&(!k||+n===demoMode))out.push(id);
  if(index===15&&(key==='previews'||key==='gallery'&&k==='open'))out.push(id);
  if(key===tabGroups[index]&&(!k||+n===tab)&&(n!=='reset'||tab===1))out.push(id);
  if(index===18&&tab===1&&key==='metric'||index===19&&tab===0&&key==='option'||index===20&&key==='member')out.push(id);
 }
 if(stepped()&&revealStep<revealQueue.length-1)out.unshift('reveal');
 if(!$('child-up').disabled)out.push('up');
 if(!$('child-down').disabled)out.push('down');
 return [...out,'chapters','fullscreen'];
}
function state(){
 const gallery=stage().querySelector('.research-caption'), v=stage().querySelector('video'), g=tabGroups[index];
 const heading=stage().querySelector('h1,h2')?.textContent.trim();
 const tab=stage().querySelector('.section-sidebar [aria-pressed=true]')?.getAttribute('aria-label');
 const selection=index===12?WaveQuality.label():document.querySelector('#remote-detail h2')?.textContent||gallery?.textContent||stage().querySelector('.p07-detail strong')?.textContent||tab||'';
 return {type:'state',controls:controls(),step:revealStep,steps:revealQueue.length,chapter:started?slides[index].part:0,slide:started?index:-1,title:started?(heading||slides[index].title):'Home',selection,
   tab:g?tabs[g]:null,demo:demoMode,frames:[...stage().querySelectorAll('.demo-counter')].map(x=>x.textContent),paused:demoPaused,
   gallery:evidenceTrigger?.dataset.evidenceKind||null,metric:index===18?activeMetric:null,revenue:index===18?forecastRevenue:null,
   playing:v?!v.paused:null,muted:v?v.muted:null,intro:introOpened,importing:!$('screen-modal').hidden,fullscreen:document.body.classList.contains('presentation-fullscreen')};
}
const post=message=>window.chrome?.webview?.postMessage(message);
let previous='';
function publish(force=false){const s=state(),key=JSON.stringify(s);if(force||key!==previous){previous=key;post(s)}}
async function execute(id){const fn=actions.get(id);if(!fn)throw Error('Unknown action');await fn();publish(true);return state()}
window.WaveRemote={getManifest:()=>manifest,getState:state,execute};
let queue=Promise.resolve();
window.chrome?.webview?.addEventListener('message',({data})=>{
  queue=queue.then(async()=>{
    if(data.type==='hello'){post(manifest);publish(true);return}
    if(data.type==='execute'){try{await execute(data.id);post({type:'ack',id:data.id})}catch(e){post({type:'error',id:data.id,message:e.message})}}
  }).catch(e=>post({type:'error',message:e.message}));
});
if(window.chrome?.webview){setInterval(publish,350);post(manifest);publish(true)}
})();

