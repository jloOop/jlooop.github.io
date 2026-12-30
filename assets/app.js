// AJ Portfolio V24. Each page is initialised once it is in the document; every listener is removed before the next page.
const viewers={}, features={}, memory={lens:'',openStudies:[]};
const viewerFor={wave:['wave','survival'],boundary:['boundary','guide'],diode:['ybco']};
function init(key,index){
 const off=[], q=(s,el=document)=>el.querySelector(s), all=(s,el=document)=>[...el.querySelectorAll(s)];
 const on=(el,type,fn,opts)=>{if(!el)return;el.addEventListener(type,fn,opts);off.push(()=>el.removeEventListener(type,fn,opts))};
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const kit={q,all,on,off,key,index,still};
 for(const run of Object.values(features)){const stop=run(kit);if(stop)off.push(stop)}
 for(const mode of viewerFor[key]||[]){
  const raw=q('#dataset'),stop=viewers[mode](q,all,raw?JSON.parse(raw.textContent):null);
  if(stop)off.push(stop);
 }
 return ()=>off.splice(0).forEach(fn=>fn());
}

// Both views stay mounted so a change of view does not reset a calculation.
features.simulations=({q,all,on})=>{
 const links=all('.sim-switch a'),panels=all('[data-panel]');
 if(!links.length)return;
 const choose=()=>{
  const id=location.hash.split('#').pop(),selected=links.find(a=>a.dataset.choice===id)||links[0];
  for(const a of links){
   if(a===selected)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
  for(const p of panels)p.hidden=p.dataset.panel!==selected.dataset.choice;
 };
 on(window,'hashchange',choose);on(window,'aj-view',choose);choose();
};

features.theme=({q,on})=>{
 const root=document.documentElement,button=q('#theme');
 const set=light=>{
  root.dataset.theme=light?'light':'dark';
  const label='Switch to '+(light?'dark':'light')+' theme';
  button.setAttribute('aria-label',label);button.title=label;window.dispatchEvent(new Event('aj-theme'));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(root).getPropertyValue('--bg').trim());
 };
 set(root.dataset.theme==='light');
 on(button,'click',()=>{set(root.dataset.theme!=='light');try{localStorage.setItem('aj-theme',root.dataset.theme)}catch{}});
};

features.menus=({q,all,on})=>{
 const menu=q('#menu'),nav=q('#primary');
 const toggle=open=>{nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)};
 on(menu,'click',()=>{toggle(!nav.classList.contains('open'));if(nav.classList.contains('open'))q('a',nav).focus()});
 on(nav,'click',()=>toggle(false));
 const shut=e=>{
  if(!e.target.closest('#menu,#primary'))toggle(false);
  for(const d of all('.cvmenu[open]'))if(!d.contains(e.target))d.open=false;
 };
 on(document,'click',shut);on(document,'focusin',shut);
 on(document,'keydown',e=>{
  if(e.key!=='Escape')return;
  if(nav.classList.contains('open')){toggle(false);menu.focus()}
  for(const d of all('.cvmenu[open]')){d.open=false;q('summary',d).focus()}
 });
};

features.finder=({q,all,on,index})=>{
 const dialog=q('#finder'),input=q('#find'),results=q('#results');
 const plain=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-–/,.]/g,' ');
 function search(){
  const phrase=plain(input.value).trim(),words=phrase.split(/\s+/);
  const rank=([name,,keys])=>!phrase?0:plain(name)===phrase?5:plain(name).startsWith(phrase)?4:plain(name).includes(phrase)?3:plain(keys).split(' ').includes(phrase)?2:plain(keys).includes(phrase)?1:0;
  results.replaceChildren();
  for(const [name,href,keys] of index.map((v,i)=>[v,i]).sort((a,b)=>rank(b[0])-rank(a[0])||a[1]-b[1]).map(v=>v[0])){
   if(!words.every(w=>plain(name+' '+keys).includes(w)))continue;
   const li=document.createElement('li'),a=document.createElement('a');
   a.textContent=name;a.href=href;li.append(a);results.append(li);
  }
  const n=results.children.length;
  q('#count').textContent=n+(n===1?' result':' results');
  if(!n)results.textContent='Nothing found. Try “noise”, “GPU” or “layout”.';
 }
 let back;
 const open=()=>{back=document.activeElement;input.value='';search();dialog.showModal();input.focus()};
 on(input,'input',search);on(q('#search'),'click',open);
 on(q('#close'),'click',()=>dialog.close());
 on(dialog,'click',e=>{if(e.target.closest('a'))back=null;if(e.target===dialog||e.target.closest('a'))dialog.close()});
 on(dialog,'close',()=>{if(back?.isConnected)back.focus({preventScroll:true})});
 on(document,'keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey&&!e.shiftKey&&!q('#inspect').open){e.preventDefault();dialog.open?input.select():open();return}
  if(!dialog.open)return;
  const links=[input,...all('a',results)],i=links.indexOf(document.activeElement);
  if(e.key==='Enter'&&i===0&&links[1]){e.preventDefault();links[1].click()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();links[(Math.max(i,0)+links.length+(e.key==='ArrowDown'?1:-1))%links.length].focus()}
 });
 return ()=>{if(dialog.open)dialog.close()};
};

// Enlarged figures, with the panel navigation for Figure S12.
features.inspector=({q,all,on})=>{
 const box=q('#inspect'),stage=q('#enlarged'),zoom=q('#magnify'),pan=q('#pan'),panel=q('#panel-nav');
 let from;
 const span=()=>Math.max(0,stage.scrollWidth-stage.clientWidth);
 const sync=()=>{pan.value=Math.round(100*(span()?stage.scrollLeft/span():0))};
 function placePanel(id){
  const img=stage.firstElementChild;if(!img)return;
  stage.scrollTo({left:'bd'.includes(id)?.635*img.clientWidth-stage.clientWidth/2:0,top:('cd'.includes(id)?.495:.048)*img.clientHeight,behavior:'instant'});sync();
 }
 function scale(big,at='a'){
  const wall=from.dataset.panels==='wall';
  stage.classList.toggle('zoom',big);
  zoom.textContent=big?'Fit to window':'Zoom in';zoom.setAttribute('aria-pressed',big);
  panel.hidden=!wall;q('#wall-key').hidden=!wall||!big;q('#pan-label').hidden=!big;
  panel.value=wall&&big?at:'all';
  if(wall&&big)placePanel(at);else{stage.scrollTo({left:big?span()/2:0,top:0,behavior:'instant'});sync()}
 }
 on(zoom,'click',()=>scale(!stage.classList.contains('zoom')));
 on(panel,'change',()=>scale(panel.value!=='all',panel.value));
 on(pan,'input',()=>{stage.scrollLeft=span()*pan.value/100});on(stage,'scroll',sync);
 on(q('#dismiss'),'click',()=>box.close());on(box,'click',e=>{if(e.target===box)box.close()});
 on(box,'close',()=>{stage.replaceChildren();from?.focus({preventScroll:true});from=null});
 for(const b of all('[data-inspect]'))on(b,'click',()=>{
  from=b;const src=q('img,canvas',b),copy=src.cloneNode(false);
  copy.removeAttribute('id');copy.removeAttribute('loading');
  if(src.tagName==='CANVAS')copy.getContext('2d').drawImage(src,0,0);
  stage.classList.toggle('white',b.hasAttribute('data-white'));
  q('#figure-title').textContent=b.dataset.inspect+(src.tagName==='CANVAS'?', '+q('#run-clock').textContent:'');
  stage.replaceChildren(copy);box.showModal();scale(false);q('#dismiss').focus();
 });
 return ()=>{if(box.open)box.close()};
};

// The opening picture. Every position of the handle is a new solution of the 1D detector model.
features.tuner=({q,on,off,still})=>{
 const box=q('.tuner');if(!box)return;
 const canvas=q('canvas',box),dial=q('.dial',box),input=q('input',dial),area=q('.over',dial),tip=q('[data-tip]',box),out=q('[data-caught]',box);
 const [lo,hi]=dial.dataset.range.split(' ').map(Number),top=.8;
 let run,kappa,upto=100,frame=0,wait=0,held=false,slow=false;
 const paint=()=>ridges(canvas,run,kappa,upto);
 function solve(){
  const x=input.value/input.max;kappa=lo*(hi/lo)**x;const start=performance.now();run=packet(kappa,held&&slow);if(!held)slow=performance.now()-start>30;
  const got=1-run.left[100],pct=Math.round(100*got)+'%',weak=kappa<1.127;
  out.textContent=pct;
  dial.style.setProperty('--x',100*x+'%');dial.style.setProperty('--y',100*(1-got/top)+'%');
  const text=got>.7615?'Near the best setting for this packet by time 40.':
   got>.72?(weak?'Nearly there. A little stronger.':'Just past the best setting.'):
   got>.45?(weak?'Better, but part of the wave still comes back.':'Too strong. The wave starts to bounce off the detector itself.'):
   weak?'With a weak detector, most of the wave returns.':'Far too strong. Most of the wave never gets in.';
  tip.textContent=text;input.setAttribute('aria-valuetext',pct+' detection probability. '+text);
  canvas.setAttribute('aria-label','Probability density of a wave packet over position and time. '+pct+' detection probability by time 40. '+text);
 }
 const queue=()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;upto=100;cancelAnimationFrame(frame);solve();paint()})};
 const at=e=>{const r=dial.getBoundingClientRect();input.value=Math.round(input.max*Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)));queue()};
 on(dial,'pointerdown',e=>{if(e.button)return;held=true;dial.setPointerCapture?.(e.pointerId);input.focus({preventScroll:true});at(e)});
 on(dial,'mousedown',e=>e.preventDefault()); // keeps the focus on the slider for the arrow keys
 on(dial,'pointermove',e=>{if(held)at(e)});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])on(dial,t,()=>{if(held){held=false;if(slow)queue()}});
 on(input,'input',queue);
 solve();
 // One pass through time when the page opens, then it stays still.
 if(!still.matches&&!memory.opened&&scrollY<200&&!document.hidden){
  memory.opened=true;let begin=0;upto=0;
  const tick=now=>{begin=begin||now;upto=Math.min(100,(now-begin)/16);paint();if(upto<100)frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);
 }
 paint();
 const again=()=>paint();
 on(window,'aj-slide',again);on(window,'aj-theme',again);
 on(window,'beforeprint',()=>{const r=document.documentElement,t=r.dataset.theme;upto=100;r.dataset.theme='light';paint();r.dataset.theme=t});on(window,'afterprint',again);
 if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(again);ro.observe(canvas);off.push(()=>ro.disconnect())}else on(window,'resize',again);
 return ()=>{cancelAnimationFrame(frame);cancelAnimationFrame(wait)};
};

// What I did in each stage of each project. One tab stop, arrow keys inside.
features.map=({q,all,on})=>{
 const map=q('.map');if(!map)return;
 const say=q('.saying'),cells=all('.cell[data-say]',map);
 const narrow=matchMedia('(max-width:680px)');
 const inline=document.createElement('td');inline.colSpan=7;inline.className='row-note';inline.setAttribute('aria-hidden','true');
 const moveNote=()=>{
   if(!narrow.matches){inline.remove();return}
   const cell=cells.find(c=>c.classList.contains('held'));
   if(cell)cell.closest('tr').append(inline);
 };
 on(narrow,'change',moveNote);
 function tell(c){
  for(const o of cells){o.classList.toggle('held',o===c);o.tabIndex=o===c?0:-1}
  const b=document.createElement('b');b.textContent=c.closest('tr').dataset.name+', '+c.dataset.stage+'. ';
  say.replaceChildren(b,c.dataset.say);
  inline.textContent=b.textContent+c.dataset.say;moveNote();
 }
 on(map,'pointerover',e=>{const c=e.target.closest('.cell[data-say]');if(c&&e.pointerType!=='touch')tell(c)});
 on(map,'click',e=>{const c=e.target.closest('.cell[data-say]');if(c)tell(c)});
 on(map,'focusin',e=>{const c=e.target.closest('.cell[data-say]');if(c)tell(c)});
 on(map,'keydown',e=>{
  const c=e.target.closest('.cell[data-say]');if(!c||!e.key.startsWith('Arrow'))return;
  const rows=all('tbody tr',map),row=c.parentElement,mine=all('.cell[data-say]',row);let to;
  if(e.key==='ArrowRight')to=mine[mine.indexOf(c)+1];
  if(e.key==='ArrowLeft')to=mine[mine.indexOf(c)-1];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   const next=rows[rows.indexOf(row)+(e.key==='ArrowDown'?1:-1)];
   if(next){const x=c.cellIndex;to=all('.cell[data-say]',next).sort((a,b)=>Math.abs(a.cellIndex-x)-Math.abs(b.cellIndex-x))[0]}
  }
  e.preventDefault();e.stopPropagation();to?.focus();
 });
};

// Reorder the map and projects, then show the matching CV or research links.
features.lens=({q,all,on,still})=>{
 const box=q('.lens');if(!box)return;
 const views=JSON.parse(q('#lens-data').textContent),note=q('.lensnote'),body=q('.map tbody'),plates=q('.plates');
 const buttons=all('button',box),start=note.innerHTML;
 const more=q('#projects .additional'),research=all('.study',more);
 function set(name,quiet){
  const v=views[name]||views.all;memory.lens=name;
  try{sessionStorage.setItem('aj-lens',name)}catch{}
  buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.lens===name));
  const rows=all('tr',body),was=new Map(rows.map(r=>[r,r.getBoundingClientRect().top]));
  // Include the two Further research cards in Selected Work only in the theory view.
  const includeResearch=!!v.includeResearch;
  if(more.hidden!==includeResearch){
   (includeResearch?plates:more).append(...research);
   more.hidden=includeResearch;
  }
  for(const id of v.order){
   const r=q('tr[data-id="'+id+'"]',body);if(r)body.append(r);
   const p=q('#'+id,plates);if(p)plates.append(p);
  }
  rows.forEach(r=>r.classList.toggle('dim',!!v.fit&&!v.fit.includes(r.dataset.id)));
  all('.cvs li').forEach(li=>li.classList.toggle('fit',li.dataset.role===name));
  note.hidden=!v.note&&!v.noteTemplate;
  if(v.noteTemplate){
   note.replaceChildren(q(v.noteTemplate).content.cloneNode(true));
  }else if(v.note){
   const link=q('.cvs li[data-role="'+name+'"] a').cloneNode(true);link.textContent='CV for this view (PDF)';
   note.replaceChildren(v.note+' ',link);
  }else note.innerHTML=start;
  if(!quiet&&!still.matches&&body.animate)for(const r of rows){
   const d=was.get(r)-r.getBoundingClientRect().top;
   if(d)r.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
 }
 buttons.forEach(b=>on(b,'click',()=>set(b.dataset.lens)));
 let name=memory.lens;
 try{name=name||sessionStorage.getItem('aj-lens')||''}catch{}
 name=new URLSearchParams(location.search).get('for')&&!memory.lens?new URLSearchParams(location.search).get('for'):name;
 name=name||document.documentElement.dataset.view||'';
 if(views[name]&&name!=='all')set(name,true);
};

// Code excerpts: one open at a time beside the list, or under its heading on a phone.
features.code=({q,all,on})=>{
 const box=q('.code');if(!box)return;
 const tabs=all('.tab',box),pane=t=>q('#'+t.getAttribute('aria-controls'),box),slim=matchMedia('(max-width:940px)');
 const open=t=>tabs.forEach(o=>{const is=o===t;o.setAttribute('aria-expanded',is);pane(o).hidden=!is});
 tabs.forEach(t=>on(t,'click',()=>open(slim.matches&&t.getAttribute('aria-expanded')==='true'?null:t)));
 box.classList.add('ready');open(slim.matches?null:tabs[0]);
};

features.versus=({q,all,on})=>{
 for(const box of all('.versus')){
  const input=q('input',box);
  const put=()=>{box.style.setProperty('--x',input.value+'%');input.setAttribute('aria-valuetext',input.value+'% drawing, '+(100-input.value)+'% photograph')};
  on(input,'input',put);put();
 }
};

// Controls use the native details/summary keyboard and accessibility model.
// Expanding more than one project lets a reader compare experiments and simulations.
function openForDocument(root){
 const opened=[...root.querySelectorAll('details.study,details.section-details')].filter(s=>!s.open);
 opened.forEach(s=>s.open=true);
 return ()=>opened.forEach(s=>s.open=false);
}
features.disclosures=({q,all,on,key})=>{
 if(key!=='home')return;
 const rows=all('details.study'),allButton=q('.all-studies');
 const sections=all('.section-details'),allDetails=[...rows,...sections];
 const identity=d=>d.id||d.parentElement.id;
 const report=()=>{
  allButton.textContent=rows.every(d=>d.open)?'Collapse all projects':'Expand all projects';
 };
 const closeToHeading=d=>{
  const head=q('summary',d);
  d.open=false;
  head.focus({preventScroll:true});
  head.scrollIntoView({block:'start'});
 };
 for(const d of allDetails){
  if(memory.openStudies?.includes(identity(d)))d.open=true;
  const close=document.createElement('button');
  close.type='button';close.className='study-close requires-js';
  close.textContent=d.classList.contains('study')?'Close project':'Close section';
  d.append(close);
  on(close,'click',()=>closeToHeading(d));
  on(d,'toggle',report);
  on(d,'keydown',e=>{
   if(e.key==='Escape'&&d.open&&!document.body.classList.contains('presenting')&&
      !e.target.closest('input,select,dialog')&&!e.defaultPrevented){
    e.preventDefault();closeToHeading(d);
   }
  });
 }
 on(allButton,'click',()=>{
  const shouldOpen=!rows.every(d=>d.open);
  rows.forEach(d=>d.open=shouldOpen);
  report();
 });
 function expandAnchor(hash){
  const found=allDetails.find(d=>'#'+identity(d)===hash);
  if(found)found.open=true;
 }
 // Resolve heading links on first load, on history navigation and on repeated clicks.
 expandAnchor(location.hash);
 on(window,'hashchange',()=>expandAnchor(location.hash));
 on(document,'click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
  const a=e.target.closest('a[href^="#"]');
  if(a)expandAnchor(a.getAttribute('href'));
 },true);
 let restore=null;
 on(window,'beforeprint',()=>{if(!restore)restore=openForDocument(q('main'));window.dispatchEvent(new Event('aj-slide'))});
 on(window,'afterprint',()=>{restore?.();restore=null});
 report();
 return ()=>{restore?.();memory.openStudies=allDetails.filter(d=>d.open).map(identity)};
};

features.measurements=({q,all,on})=>{
 const box=q('[data-evidence]');if(!box)return;
 const buttons=all('button[aria-controls]',box);
 const show=current=>{
  for(const b of buttons){
   b.setAttribute('aria-pressed',String(b===current));
   q('#'+b.getAttribute('aria-controls'),box).hidden=b!==current;
  }
  if(document.body.classList.contains('presenting'))window.dispatchEvent(new Event('resize'));
 };
 for(const b of buttons)on(b,'click',()=>show(b));
};
features.gains=({q,all,on})=>{
 for(const box of all('[data-gains]')){
  const facts=JSON.parse(q('script',box).textContent),line=q('.told-line',box),buttons=all('.pick button',box);
  const set=g=>{
   buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===g));
   all('g[data-gain]',box).forEach(el=>{el.classList.toggle('on',el.dataset.gain===g);if(el.dataset.gain===g)el.parentNode.append(el)});
   line.textContent=facts[g];
  };
  buttons.forEach(b=>on(b,'click',()=>set(b.dataset.g)));set('1000');
 }
};

// A digitized voltage trace is unreliable for an efficiency ratio near onset.
// Use the drive envelope sampled for this load, not a cap on the displayed result.
function efficiencyAt(amplitude,load,volts,pin,samples){
 const omit=reason=>({value:'–',reason});
 if(load!==0&&(!samples.length||amplitude<samples[0][0]||amplitude>samples.at(-1)[0])){
  if(!samples.length)return omit('Efficiency unavailable for this load.');
  const lower=samples[0][0],upper=samples.at(-1)[0];
  return omit('Efficiency is shown for drives from '+lower+' to '+upper+' μA at this load. Near zero power, small errors in the digitized curve can dominate the ratio.');
 }
 if(!Number.isFinite(pin)||pin<=5)return omit('Input power is too low to estimate efficiency reliably from the digitized curve.');
 const out=-load*volts;
 if(out<0)return omit('At this setting the junction draws power from the DC source.');
 return {value:(100*out/pin).toFixed(0)+'%',reason:''};
}

// The diode calculation runs here: interpolate the measured DC curve, average it over one drive cycle.
features.live=({q,all,on,off})=>{
 for(const box of all('.live')){
  const {iv,loads,measured,points}=JSON.parse(q('script',box).textContent),screens=q('.screens',box),drive=q('[data-drive]',box),pick=q('[data-load-pick]',box),goals=all('[data-goal]',box);
  const N=720,s=Float64Array.from({length:N},(_,k)=>Math.sin(2*Math.PI*(k+.5)/N));
  const V=x=>{
   if(x<=iv[0][0])return iv[0][1];if(x>=iv.at(-1)[0])return iv.at(-1)[1];
   let a=0,b=iv.length-1;while(b-a>1){const m=a+b>>1;iv[m][0]<=x?a=m:b=m}
   return iv[a][1]+(iv[b][1]-iv[a][1])*(x-iv[a][0])/(iv[b][0]-iv[a][0]);
  };
  const mean=(a,l)=>{let t=0;for(const w of s)t+=V(l+a*w);return t/N},fed=(a,l)=>{let t=0;for(const w of s)t+=V(l+a*w)*a*w;return t/N};
  const curves=loads.map(l=>Array.from({length:101},(_,i)=>[i/5,mean(i/5,l)]));
  const f=v=>(+v.toFixed(1)).toString(),minus=v=>v.replace('-','−');
  const path=(p,X,Y)=>'M'+p.map(([a,b])=>f(X(a))+' '+f(Y(b))).join('L');
  let hit=null;
  function draw(){
   const W=Math.max(280,Math.round(screens.clientWidth)),slim=W<520,a=+drive.value,k=+pick.value,l=loads[k];
   const w=slim?W:Math.floor((W-30)/2),h=slim?138:166,H=slim?214:226,L=40,B=26,T=24,top=slim?2*h+16:h+14;
   const m=mean(a,l),series=measured[k],near=series.reduce((p,c)=>Math.abs(c[0]-a)<Math.abs(p[0]-a)?c:p),has=Math.abs(near[0]-a)<=.050001&&near[1]>-15;
   const y1=v=>T+(1250-v)/2650*(h-T-B),x1=i=>L+(i+26)/52*(w-L-8);
   const ox=slim?0:w+30,oy=slim?h+8:0,x2=t=>ox+L+t/5*(w-L-8);
   const grid=(x,y0,y,xe)=>'<path class="grid" d="M'+f(x)+' '+f(y0+y)+'H'+f(xe)+'"/>';
   let g='<svg viewBox="0 0 '+W+' '+(top+H)+'" role="img" aria-label="'+minus('At '+a.toFixed(1)+' microamperes and an opposing current of '+l+' microamperes the calculated average is '+m.toFixed(0)+' microvolts.')+'">';
   // measured DC curve and the part the drive sweeps
   g+='<text class="ttl" x="0" y="12">1. The measured DC curve (mV)</text>';
   for(const v of [-1000,0,1000])g+=grid(L,0,y1(v),w-8)+'<text x="'+(L-6)+'" y="'+f(y1(v)+4)+'" text-anchor="end">'+minus(String(v/1000))+'</text>';
   for(const i of [-20,0,20])g+='<text x="'+f(x1(i))+'" y="'+(h-8)+'" text-anchor="middle">'+minus(i+(i===20?' μA':''))+'</text>';
   const inside=iv.filter(p=>p[0]>=-26&&p[0]<=26),lo=Math.max(-26,l-a),hi=Math.min(26,l+a);
   g+='<path class="rest" d="'+path(inside,x1,y1)+'"/>';
   if(a>0)g+='<path class="sweep" d="'+path([[lo,V(lo)],...inside.filter(p=>p[0]>lo&&p[0]<hi),[hi,V(hi)]],x1,y1)+'"/>';
   // voltage during one cycle, same voltage axis
   const cyc=Array.from({length:181},(_,i)=>{const t=i/36;return [t,V(l+a*Math.sin(2*Math.PI*t/5))]});
   const Y=v=>oy+y1(v),area=c=>path(cyc.map(([t,v])=>[t,c(v)]),x2,Y)+'V'+f(Y(0))+'H'+f(x2(0))+'Z';
   g+='<text class="ttl" x="'+ox+'" y="'+(oy+12)+'">2. Voltage during one cycle (mV)</text>';
   for(const v of [-1000,0,1000])g+=grid(ox+L,oy,y1(v),ox+w-8)+(slim?'<text x="'+(L-6)+'" y="'+f(Y(v)+4)+'" text-anchor="end">'+minus(String(v/1000))+'</text>':'');
   for(const t of [0,2.5,5])g+='<text x="'+f(x2(t))+'" y="'+(oy+h-8)+'" text-anchor="'+(t===5?'end':'middle')+'">'+t+(t===5?' ms':'')+'</text>';
   g+='<path class="pos" d="'+area(v=>Math.max(v,0))+'"/><path class="neg" d="'+area(v=>Math.min(v,0))+'"/><path class="avg" d="M'+f(x2(0))+' '+f(Y(m))+'H'+f(x2(5))+'"/><text class="avgt" x="'+f(x2(5))+'" y="'+f(Y(m)-6)+'" text-anchor="end">average '+minus(m.toFixed(0))+' μV</text>';
   // average against amplitude, with the measurement
   const X=v=>L+v/20*(W-L-10),Z=v=>top+T+(230-v)/240*(H-T-34);
   g+='<text class="ttl" x="0" y="'+(top+12)+'">3. The average (μV), against what we measured</text>';
   for(const v of [0,50,100,150,200])g+=grid(L,0,Z(v),W-10)+'<text x="'+(L-6)+'" y="'+f(Z(v)+4)+'" text-anchor="end">'+v+'</text>';
   for(const v of [0,5,10,15,20])g+='<text x="'+f(X(v))+'" y="'+f(Z(-10)+17)+'" text-anchor="middle">'+v+'</text>';
   g+='<text x="'+(W-10)+'" y="'+(top+H-1)+'" text-anchor="end">Drive amplitude (μA)</text>';
   const thin=curves.map((c,i)=>i===k?'':'<path class="others" d="'+path(c.filter(p=>p[1]>-9),X,Z)+'"/>').join('');
   const dots=(d,r)=>d.filter(p=>p[1]>-9&&p[0]<=20).map(([i,v])=>'M'+f(X(i)-r)+' '+f(Z(v))+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0').join('');
   g+=thin;
   g+='<path class="meas" d="'+dots(series.filter((_,j)=>j%2===0),2.5)+'"/><path class="model" d="'+path(curves[k].filter(p=>p[1]>-9),X,Z)+'"/>';
   if(m>-9)g+='<path class="cursor" d="M'+f(X(a))+' '+f(Z(-6))+'V'+f(Z(m)+7)+'"/><circle class="ring" r="5.5" cx="'+f(X(a))+'" cy="'+f(Z(m))+'"/>';
   g+='<rect class="hit" x="'+L+'" y="'+(top+T)+'" width="'+(W-L-10)+'" height="'+(H-T-30)+'"/></svg>';
   screens.innerHTML=g;
   hit={x0:L/W,x1:(W-10)/W};
   q('[data-drive-out]',box).textContent=a.toFixed(1)+' μA';
   drive.setAttribute('aria-valuetext',a.toFixed(1)+' microamperes, calculated '+m.toFixed(0)+' microvolts');
   const pin=fed(a,l),samples=points[k],spot=samples.find(p=>Math.abs(p[0]-a)<=.050001);
   const put=(key,v)=>{q('['+key+']',box).textContent=v};
   const watt=p=>minus((Math.abs(p)<.5?0:p/1000).toFixed(Math.abs(p)>=.5&&Math.abs(p)<30?3:2))+' nW';
   const eta=efficiencyAt(a,l,m,pin,samples);
   put('data-calc',minus(m.toFixed(0))+' μV');put('data-calc-p',watt(-l*m));put('data-calc-e',eta.value);
   put('data-meas',has?minus(near[1].toFixed(0))+' μV':'–');
   put('data-meas-p',spot?watt(spot[1]):has?watt(-l*near[1]):'–');
   put('data-meas-e',!l&&has&&pin>5?'0%':spot?spot[2].toFixed(0)+'%':'–');
   const note=q('[data-operating-note]',box);
   note.textContent=eta.reason;note.hidden=!eta.reason;
   for(const b of goals)b.setAttribute('aria-pressed',b.dataset.goal===k+' '+a);
  }
  let held=false;
  const drag=e=>{
   const svg=q('svg',screens),r=svg.getBoundingClientRect();
   drive.value=Math.min(20,Math.max(0,20*((e.clientX-r.left)/r.width-hit.x0)/(hit.x1-hit.x0)));draw();
  };
  on(screens,'pointerdown',e=>{if(e.target.classList.contains('hit')){held=true;screens.setPointerCapture?.(e.pointerId);drag(e)}});
  on(screens,'pointermove',e=>{if(held)drag(e)});
  for(const t of ['pointerup','pointercancel'])on(screens,t,()=>{held=false});
  on(drive,'input',draw);
  on(pick,'change',()=>{const k=+pick.value,best=curves[k].reduce((p,c)=>c[1]>p[1]?c:p);drive.value=best[0];draw()});
  goals.forEach(b=>on(b,'click',()=>{const [k,a]=b.dataset.goal.split(' ');pick.value=k;drive.value=a;draw()}));
  q('.dials',box).hidden=q('.verdict',box).hidden=q('.goals',box).hidden=false;
  draw();
  let w=screens.clientWidth;const adapt=()=>{const now=screens.clientWidth;if(now>40&&Math.abs(now-w)>1){w=now;draw()}};
  on(window,'aj-slide',adapt);
  on(box.closest('details.study'),'toggle',adapt);
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(adapt);ro.observe(screens);off.push(()=>ro.disconnect())}else on(window,'resize',adapt);
 }
};

// Present the homepage as slides.
features.present=({q,all,on,key})=>{
 const button=q('#present'),bar=q('.stagebar'),main=q('main');
 if(key!=='home'||!bar){button.hidden=true;return}
 let at=-1,y=0,restoreView=null;
 const live=()=>document.body.classList.contains('presenting'),slides=()=>all('[data-slide]',main);
 function fit(s){
  s.style.zoom=1;
  const k=Math.min((main.clientWidth-Math.max(48,main.clientWidth*.09))/s.offsetWidth,(innerHeight-56-24)/s.offsetHeight,1.7);
  s.style.zoom=Math.max(.6,k).toFixed(3);
 }
 function show(n){
  const list=slides();at=Math.min(list.length-1,Math.max(0,n));
  list.forEach((s,i)=>{s.classList.toggle('now',i===at);if(i!==at)s.style.zoom=''});
  document.body.classList.toggle('opening',at===0);
  main.scrollTop=0;list[at].style.zoom=1;window.dispatchEvent(new Event('aj-slide'));fit(list[at]);
  q('[data-count]',bar).textContent=(at+1)+' of '+list.length;
  q('.meter i',bar).style.width=100*(at+1)/list.length+'%';
  q('[data-prev]',bar).disabled=at===0;q('[data-next]',bar).disabled=at===list.length-1;
 }
 function start(){
  y=scrollY;const list=slides();
  let n=list.findIndex(s=>(s.closest('.study')||s).getBoundingClientRect().bottom>innerHeight*.35);if(n<0)n=0;
  restoreView=openForDocument(main);
  document.body.classList.add('presenting');show(n);
  document.documentElement.requestFullscreen?.().catch(()=>{});
  q('[data-next]',bar).focus();
 }
 function stop(){
  if(!live())return;
  const s=slides()[at];document.body.classList.remove('presenting','opening');
  slides().forEach(el=>{el.classList.remove('now');el.style.zoom=''});
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  restoreView?.();restoreView=null;window.dispatchEvent(new Event('aj-slide'));
  const anchor=s?.closest('.study')||s;
  if(anchor)window.scrollTo(0,anchor.getBoundingClientRect().top+scrollY-70);else window.scrollTo(0,y);
  button.focus({preventScroll:true});
 }
 on(button,'click',start);on(q('[data-prev]',bar),'click',()=>show(at-1));on(q('[data-next]',bar),'click',()=>show(at+1));on(q('[data-stop]',bar),'click',stop);
 on(document,'fullscreenchange',()=>{if(live())document.fullscreenElement?setTimeout(()=>live()&&fit(slides()[at]),80):stop()});
 on(window,'resize',()=>{if(live()&&at>=0)fit(slides()[at])});
 on(document,'keydown',e=>{
  if(!live()||q('#inspect').open||q('#finder').open||e.ctrlKey||e.metaKey||e.altKey)return;
  const busy=e.target.closest?.('input,select,.cell');
  if(e.key==='Escape'){e.preventDefault();stop();return}
  if(e.key==='PageDown'||(!busy&&(e.key==='ArrowRight'||e.key==='ArrowDown'))){e.preventDefault();show(at+1)}
  if(e.key==='PageUp'||(!busy&&(e.key==='ArrowLeft'||e.key==='ArrowUp'))){e.preventDefault();show(at-1)}
  if(!busy&&e.key==='Home'){e.preventDefault();show(0)}
  if(!busy&&e.key==='End'){e.preventDefault();show(slides().length-1)}
 });
 return ()=>{restoreView?.();document.body.classList.remove('presenting','opening')};
};
