// Perspective and color progression of the original wave-packet exhibit.
viewers.wave=(q,all)=>{
const canvas=q('.packet canvas'),ctx=canvas.getContext('2d'),time=q('#time'),play=q('#play');
let run,held=false,kappa=0,mirror=false,frame=100,playing=false,stamp=0,req;
const box=q('.dial'),input=q('input',box),[lo,hi]=box.dataset.range.split(' ').map(Number);
function solve(){
 kappa=mirror?0:lo*(hi/lo)**(input.value/input.max);run=packet(kappa,held);
 const got=1-run.left[100];box.style.setProperty('--x',mirror?'0%':100*input.value/input.max+'%');box.style.setProperty('--y',100*(1-got/.8)+'%');
 q('#strength').textContent='κ = '+(kappa<10?+kappa.toFixed(2):kappa.toFixed(0));
 all('[data-kappa]').forEach(b=>b.setAttribute('aria-pressed',mirror?b.dataset.kappa==='0':b.dataset.kappa===input.value));
}
const tone=k=>getComputedStyle(canvas).getPropertyValue(k).trim(),veil=(k,a)=>'color-mix(in srgb,'+tone(k)+' '+a+'%,transparent)';
function draw(){
 const w=canvas.getBoundingClientRect().width, scale=Math.min(3,Math.max(1.65,w/800*devicePixelRatio*1.35));
 if(!w||!canvas.isConnected)return;
 canvas.width=800*scale;canvas.height=452*scale;
 const c=ctx,ramp=['--w1','--w2','--w3','--w4','--w5'].map(tone);c.scale(scale,scale);
 const mobile=w<490, last=frame;
 const X=(i,f)=>(mobile?79:68)+(mobile?495:523)*i/399+156*f/100;
 const Y=(i,f,z=0)=>254-93*i/399+161*f/100-z*735;
 const line=(x,y,x2,y2,stroke,lw=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()};
 const label=(txt,x,y,align='center',color=tone('--i-muted'))=>{c.font=(mobile?30:17)+'px "Sofia Sans", Helvetica, Arial, sans-serif';c.textAlign=align;c.fillStyle=color;c.fillText(txt,x,y)};
 const grid=veil('--i-muted',26);
 for(let i=0;i<=400;i+=40){const j=Math.min(i,399);line(X(j,0),Y(j,0),X(j,100),Y(j,100),grid)}
 for(let f=0;f<=100;f+=10)line(X(0,f),Y(0,f),X(399,f),Y(399,f),grid);
 for(let i=0;i<=2;i++){let h=i*.1;line(X(0,0),Y(0,0,h),X(0,0),Y(0,0,h+(i<2?.1:.075)),grid);line(X(0,0)-5,Y(0,0,h),X(0,0)+5,Y(0,0,h),grid);
 if(i>0)label(h.toFixed(1),X(0,0)-9,Y(0,0,h)+6,'right')}
 const rho=run.rho,deep=tone('--i-deep'),front=tone('--i-heading');
 for(let f=0;f<=last;f++){
   const curve=new Path2D();curve.moveTo(X(0,f),Y(0,f,rho[f*400]));
   for(let i=1;i<400;i++){curve.lineTo(X(i,f),Y(i,f,rho[f*400+i]))}
   const face=new Path2D(curve);
   face.lineTo(X(399,f),Y(399,f));face.lineTo(X(0,f),Y(0,f));face.closePath();
   c.fillStyle=f===last?veil('--w5',24):deep;c.fill(face);
   const p=Math.min(3,Math.floor(f/25)),frac=(f-p*25)/25;
   const mix=(ch)=>Math.round(parseInt(ramp[p].slice(ch,ch+2),16)*(1-frac)+parseInt(ramp[p+1].slice(ch,ch+2),16)*frac);
   c.strokeStyle=f===last?front:'rgba('+mix(1)+','+mix(3)+','+mix(5)+','+(f%5===0? .99:.72)+')';
   c.lineWidth=f===last?2.45:f%5===0?1.54:.88;c.lineJoin='round';c.stroke(curve);
 }
 for(let f of [0,50,100]){label(''+f*.4,X(0,f)-(mobile?20:13),Y(0,f)+10,'right')}
 c.save();c.translate(mobile?92:87,375);c.rotate(.801);label('Time',0,0);c.restore();
 for(let i of [0,100,200,300,399]){
  if(mobile&&(i===100||i===300))continue;
  label(i===399?'39.9':String(i/10),X(i,100)+6,Y(i,100)+(mobile?33:29));
 }
 c.save();c.translate(mobile?609:621,406);c.rotate(-.172);label('Position z',0,0);c.restore();
}
function update(){
 frame=+time.value;
 const t=(frame*.4).toFixed(1),got=100*Math.max(0,1-run.left[frame]),pct=got.toFixed(got>=99.5||got<.05?0:1)+'%',strong=kappa>1.127;
 time.style.setProperty('--pct',frame+'%');time.setAttribute('aria-valuetext',t+' simulation units, '+pct+' detected');
 q('#clock').textContent='t = '+t;q('#percent').textContent=pct;q('#percent-of').textContent='detected by t = '+(+t).toString();
 input.setAttribute('aria-valuetext','kappa '+kappa.toFixed(2)+', '+pct+' detected');
 canvas.setAttribute('aria-label','Probability density over position and time through t = '+t+', detector strength '+kappa.toFixed(2)+'. '+pct+' detected.');
 const end=1-run.left[100];
 q('#caption').textContent=!kappa?'No detector, only walls. The whole wave stays inside and interferes with itself.':end>.7615?'Near the best setting for this packet by time 40.':end>.72?'Close to the best setting.':strong?'Too strong. The detector itself starts to reflect.':'Too weak. The wall behind the detector sends the wave back.';
 draw()
}
function pause(){
 playing=false;cancelAnimationFrame(req);play.setAttribute('aria-label','Play simulation');q('path',play).setAttribute('d','M4 2l10 6-10 6z')
}
function tick(now){
 if(!playing)return;
 if(now-stamp>84){stamp=now;time.value=frame+1;update()}
 if(frame>=100)pause();else req=requestAnimationFrame(tick)
}
play.onclick=()=>{
 if(playing){pause();return}
 if(frame===100){time.value=0;update()}
 playing=true;stamp=performance.now();play.setAttribute('aria-label','Pause simulation');q('path',play).setAttribute('d','M3 2h3v12H3zm7 0h3v12h-3z');req=requestAnimationFrame(tick)
};
time.oninput=()=>{pause();update()};
let wait=0;
const queue=()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;solve();update()})};
input.oninput=()=>{mirror=false;queue()};
all('[data-kappa]').forEach(b=>b.onclick=()=>{mirror=b.dataset.kappa==='0';input.value=b.dataset.kappa;queue()});
const at=e=>{const r=box.getBoundingClientRect();mirror=false;input.value=Math.round(input.max*Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)));queue()};
box.onpointerdown=e=>{if(e.button)return;held=true;box.setPointerCapture?.(e.pointerId);input.focus({preventScroll:true});at(e)};
box.onmousedown=e=>e.preventDefault();
box.onpointermove=e=>{if(held)at(e)};
box.onpointerup=box.onpointercancel=box.onlostpointercapture=()=>{if(held){held=false;queue()}};

q('#replay').onclick=()=>{pause();time.value=0;update();play.click()};
const hide=()=>{if(document.hidden)pause()};
document.addEventListener('visibilitychange',hide);
window.addEventListener('pagehide',pause);window.addEventListener('hashchange',pause);
window.addEventListener('aj-theme',draw);
const observer=new ResizeObserver(draw);observer.observe(canvas);
const visible='IntersectionObserver' in window?new IntersectionObserver(es=>{if(!es[0].isIntersecting)pause()}):null;
visible?.observe(q('.packet'));
document.fonts.ready.then(draw);solve();update();
return ()=>{pause();window.removeEventListener('aj-theme',draw);observer.disconnect();visible?.disconnect();window.removeEventListener("pagehide",pause);window.removeEventListener("hashchange",pause);document.removeEventListener('visibilitychange',hide)};
};
viewers.guide=(q,all,rows)=>{
 const pct=x=>(100*x).toFixed(1)+'%';
 const choices=all('[data-omega]');
 const xmax=rows.at(-1)[0], x=w=>57+279*w/xmax, y=v=>172-v*150;
 function plot(k,idx){
   const row=rows[idx],w=row[0];
   let s='<svg viewBox="0 0 364 218" role="img" aria-label="'+(k===1?'Stationary absorption':'Detection by time 40')+' versus confinement. '+pct(row[k])+' at omega '+w+'. Full values in the table.">';
   for(const v of [0,.25,.5,.75,1]){
     s+='<path stroke="var(--guide)" d="M57 '+y(v)+'H336"/><text x="43" y="'+(y(v)+4)+'" text-anchor="end">'+(v*100)+'%</text>';
   }
   for(let v=0;v<=xmax;v+=50){
     s+='<text x="'+x(v)+'" y="192" text-anchor="middle">'+v+'</text>';
   }
   s+='<text x="195" y="213" text-anchor="middle">Confinement ω</text>';
   s+='<path stroke="currentColor" stroke-dasharray="3 4" d="M'+x(w)+' 19V172" opacity=".8"/>';
   for(const r of rows)s+='<circle fill="currentColor" cx="'+x(r[0])+'" cy="'+y(r[k])+'" r="4.3"><title>ω = '+r[0]+', '+pct(r[k])+'</title></circle>';
   s+='<circle cx="'+x(w)+'" cy="'+y(row[k])+'" fill="none" r="8" stroke="currentColor" stroke-width="2"/></svg>';
   q('#graph'+k).innerHTML=s;
   const difference=(100*(rows[0][k]-row[k])).toFixed(1);
   q('#delta'+k).textContent=idx===0?'Reference, ω = 1':Math.abs(difference).toFixed(1)+' percentage points '+(difference>=0?'below':'above')+' ω = 1';
 }
 function select(i){
   choices.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
   let [w,a,d]=rows[i];
   q('#stat').textContent=pct(a);q('#packet').textContent=pct(d);
   q('#mobile-stat').textContent=pct(a);q('#mobile-packet').textContent=pct(d);
   plot(1,i);plot(2,i);
   const one=w>Math.PI*Math.PI/2;
   q('#mode-insight').textContent='At ω = '+w+', '+(one?'only the transverse ground mode can propagate.':'several transverse modes can propagate.')+' At k = κ = π, keeping just the ground mode predicts 100% absorption. The full stationary calculation gives '+pct(a)+'.';
   q('#mode-why').textContent=one?
    'Excited modes decay away from the detector. Their amplitude at the surface changes how much of the incoming beam is reflected.':
    'Several modes can carry reflected flux away. Other modes decay into the guide and still affect the response at the detector.';
   q('#interpret').textContent='At ω = '+w+', the detector absorbs '+pct(a)+' of the steady incident flux. In the finite guide, '+pct(d)+' of the packet has been detected by time 40. '+(i===0?'This is the widest guide in the sample.':'Both fractions are lower than in the widest guide.');
 }
 choices.forEach((b,i)=>{b.onclick=()=>select(i);b.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
     const j=e.key==='Home'?0:e.key==='End'?choices.length-1:Math.max(0,Math.min(choices.length-1,i+(e.key==='ArrowRight'?1:-1)));
     e.preventDefault();choices[j].focus();select(j)
   }
 }});
 select(rows.length-1);

};

// Fixed tangential direction. Inputs k, κ, R are in multiples of π; the ratio is scale invariant.
// Jozani, arXiv:2606.25650v4, Eqs. (24)–(28). This is not a finite-guide solver.
viewers.boundary = q => {
  const controls=['normal','coupling','lateral','angle'].map(i=>q('#'+i));
  const pct=a=>(a*100).toFixed(1)+'%';
  const unit=v=>v===0?'0':(v===1?'':String(v))+'π';
  function render(){
    const [k,c,r,angle]=controls.map((el,i)=>i===3?+el.value:+el.value/20);
    const labels=[unit(k),unit(c),unit(r),angle+'°'];
    controls.forEach((el,i)=>{
      q('#'+el.id+'-value').textContent=labels[i];
      el.setAttribute('aria-valuetext',labels[i]);
    });
    const absorption=x=>4*k*c/((k+c)**2+x*x);
    // r± = (ik - iκ ∓ R)/(ik + iκ ± R) in the two local eigenchannels.
    // The plots use units of π for all three wave numbers.
    const den=(k+c)**2+r*r,re=(k*k-c*c-r*r)/den,im=2*k*r/den;
    const magnitude=Math.hypot(re,im),phi=Math.atan2(im,re)*180/Math.PI;
    const deg=n=>(n<0?'−':'')+Math.abs(n).toFixed(1)+'°';
    const aPhase=magnitude===0?'Undefined':deg(phi);
    const bPhase=magnitude===0?'Undefined':deg(im===0?phi:-phi);
    q('#phase-plus').textContent=aPhase;
    q('#phase-minus').textContent=bPhase;
    q('#phase-size').textContent=magnitude.toFixed(3);
    const cx=86+64*re;
    for(const [suffix,sgn] of [['plus',1],['minus',-1]]){
      const cy=80-64*sgn*im,pt=q('#point-'+suffix),ray=q('#ray-'+suffix);
      pt.setAttribute('r',im===0?(sgn===1?5:3):4.4);
      pt.setAttribute('cx',cx);pt.setAttribute('cy',cy);
      ray.setAttribute('d','M86 80L'+cx+' '+cy);
    }
    q('#phase-radius').setAttribute('r',64*magnitude);
    q('#phase-graph').setAttribute('aria-label',magnitude===0?
     'No reflection. Both amplitudes are zero, so their phases are undefined.':
     'Both reflection amplitudes have magnitude '+magnitude.toFixed(3)+'. Plus phase '+aPhase+', minus phase '+bPhase+'.');
    q('#phase-remark').textContent=magnitude===0?'No reflection at this setting.':im===0?'The two amplitudes coincide.':'Same magnitude, different phases.';
    const a=absorption(r), plus=a*Math.cos(angle*Math.PI/360)**2;
    q('#absorb').textContent=pct(a);
    q('#reflect').textContent=pct(1-a);
    q('#unitbar').style.width=(100*a)+'%';
    const X=x=>50+100*x,Y=y=>200-172*y;
    const d=Array.from({length:241},(_,j)=>{
      const x=j/60;
      return (j?'L':'M')+X(x).toFixed(2)+' '+Y(absorption(x)).toFixed(2);
    }).join(' ');
    q('#local-curve').setAttribute('d',d);
    q('#local-area').setAttribute('d',d+' V200H50Z');
    q('#local-line').setAttribute('d','M'+X(r)+' 200V'+Y(a));
    q('#local-mark').setAttribute('cx',X(r));q('#local-mark').setAttribute('cy',Y(a));
    q('#spin-split').hidden=r===0;
    q('#share-plus').textContent=pct(plus);
    q('#share-minus').textContent=pct(a-plus);
    q('#basis-hint').textContent=r===0?'At R = 0 the spin basis is arbitrary. Total absorption is independent of spin.':'Fraction of incident flux absorbed in each channel.';
    const description='At k = '+labels[0]+', κ = '+labels[1]+' and R = '+labels[2]+', the boundary absorbs '+pct(a)+' and reflects '+pct(1-a)+' of the incident flux.';
    q('#local-graph').setAttribute('aria-label',description+' Absorption decreases as R increases at fixed k and κ.');
    q('#local-status').textContent=description+(r===0?
     ' The spin channels are degenerate at normal incidence. The choice of spin basis is arbitrary.':
     ' At α = '+labels[3]+', the + channel absorbs '+pct(plus)+' of the incident flux and the − channel absorbs '+pct(a-plus)+'.');
  }
  for(const el of controls)el.oninput=render;
  q('#reset-local').onclick=()=>{controls.forEach(el=>el.value=el.defaultValue);render()};
  render();
};
viewers.survival=(q,all)=>archivePlayer(q,all,JSON.parse(q('#archive-data').textContent));
// An archived run has its own simulation clock, geometry and spin preparation.
function archivePlayer(q,all,{sheet,runs}){
 const section=q('#panel-comparison-3d'), slider=q('#run-time'), play=q('#run-play');
 const {columns,tileWidth:w,tileHeight:h,frames,suggestedFramesPerSecond:fps}=sheet;
 const views=all('.run',section).map((el,j)=>{
   const canvas=q('canvas',el);
   return {canvas,ctx:canvas.getContext('2d'),img:new Image(),run:runs[j],
     number:q('strong',el),source:q('.provenance',el),bar:q('.track i',el),expand:q('button',el)};
 });
 let ready=false,dead=false,started=false,timer=null,observer;
 function display(){
   const i=+slider.value, t=runs[0].samples[i].t.toFixed(1), spoken=[];
   q('#run-clock').textContent='t = '+t;
   for(const v of views){
     const s=v.run.samples[i],label=Math.round(s.survival*100)+'%';
     v.number.textContent=label;
     v.source.textContent=s.logged?'Logged':'Interpolated';
     v.bar.style.width=(100*s.survival)+'%';
     const desc='ω = '+v.run.omega+', '+label+' remaining, '+v.source.textContent.toLowerCase();
     spoken.push(desc);
     v.expand.setAttribute('aria-label','Enlarge 3D surface at t = '+t+', '+desc);
     if(ready)v.ctx.drawImage(v.img,(i%columns)*w,Math.floor(i/columns)*h,w,h,0,0,w,h);
   }
   q('#run-prev').disabled=i===0;
   q('#run-next').disabled=i===frames-1;
   slider.setAttribute('aria-valuetext','t = '+t+'. '+spoken.join('. '));
 }
 function pause(){
   clearInterval(timer);timer=null;play.textContent='Play';
 }
 function start(){
   if(!ready||document.hidden)return;
   pause();
   if(+slider.value===frames-1){slider.value=0;display()}
   play.textContent='Pause';
   timer=setInterval(()=>{
     slider.stepUp();display();
     if(+slider.value===frames-1)pause();
   },1000/fps);
 }
 async function load(){
   if(started||dead)return;
   started=true;
   try{
     await Promise.all(views.map(async v=>{
       v.img.src=v.canvas.dataset.src;
       await v.img.decode();
       if(v.img.naturalWidth!==w*columns||v.img.naturalHeight!==h*sheet.rows)throw Error('Frame size');
     }));
     if(dead)return;
     ready=true;display();
     for(const v of views)v.expand.disabled=false;
     play.disabled=q('#run-replay').disabled=false;
   }catch{
     q('#run-status').hidden=false;
     q('#run-status').textContent='The archived surfaces could not be decoded. Use the slider to compare the two numerical records.';
   }
 }
 slider.oninput=()=>{pause();load();display()};
 q('#run-prev').onclick=()=>{slider.stepDown();slider.oninput()};
 q('#run-next').onclick=()=>{slider.stepUp();slider.oninput()};
 play.onclick=()=>timer===null?start():pause();
 q('#run-replay').onclick=()=>{slider.value=0;display();start()};
 q('#run-end').onclick=()=>{pause();load();slider.value=frames-1;display()};
 section.addEventListener('click',e=>{if(e.target.closest('[data-inspect]'))pause()},true);
 const hide=()=>{if(document.hidden)pause()};
 const onHash=()=>{pause();if(location.hash.endsWith('#comparison-3d'))load()};
 document.addEventListener('visibilitychange',hide);
 window.addEventListener('pagehide',pause);
 window.addEventListener('hashchange',onHash);
 display();
 if('IntersectionObserver' in window){
   observer=new IntersectionObserver(entries=>{
     for(const entry of entries)entry.isIntersecting?load():pause();
   },{rootMargin:'200px 0px'});
   observer.observe(q('.twins'));
 }else load();
 if(location.hash.endsWith('#comparison-3d'))load();
 return ()=>{
   dead=true;pause();observer?.disconnect();
   document.removeEventListener('visibilitychange',hide);
   window.removeEventListener('pagehide',pause);
   window.removeEventListener('hashchange',onHash);
 };
}
viewers.ybco=(q,all,samples)=>{
 const select=q('#load'), dots=q('#measured'), lines=q('#calculated');
 const inspect=q('#drive'), point=q('#sample-mark'), trace=q('#sample-trace');
 const reading=q('#sample-reading'), peak=q('#peak-drive');
 let idx=-1, data=[], best=0;
 function choose(){
   const i=+inspect.value;
   if(!data[i])return;
   const [drive,volts]=data[i], x=58+drive*521/20, y=269-volts*231/230;
   trace.setAttribute('d','M'+x+' 269V'+y+'H58');
   point.setAttribute('cx',x);point.setAttribute('cy',y);
   const displayed=drive.toFixed(1)+' μA';
   q('#drive-value').textContent=displayed;
   const label='At '+displayed+', the digitized voltage is approximately '+volts.toFixed(1)+' μV.';
   reading.textContent=label;
   inspect.setAttribute('aria-valuetext',label);
 }
 const keys=all('[data-load]');
 for(const key of keys)key.onclick=()=>{
   select.value=select.value===key.dataset.load?'all':key.dataset.load;
   show();
 };
 function show(){
   const key=select.value;
   keys.forEach(el=>el.setAttribute('aria-pressed',el.dataset.load===key));
   all('[data-curve]').forEach(g=>{
     g.style.display=key==='all'||key===g.dataset.curve?'':'none';
     q('.dots',g).style.display=dots.checked?'':'none';
     q('.calc',g).style.display=lines.checked?'':'none';
   });
   all('.leader,.peak').forEach(el=>el.style.display=key==='all'&&dots.checked?'':'none');
   const single=key!=='all'&&dots.checked;
   q('#samples').hidden=!single;
   q('#sample-focus').style.display=single?'':'none';
   if(single){
     if(idx!==+key){
       idx=+key;data=samples[idx];
       best=data.reduce((a,p,i)=>p[1]>data[a][1]?i:a,0);
       inspect.max=data.length-1;inspect.value=best;
     }
     choose();
   }
   q('#reading').textContent=key==='all'?'Select a current to isolate its curve. Select it again to show all eight. The top curve is the unloaded junction.':!dots.checked?'Calculated response from the measured DC characteristic. Select Measured to inspect the recorded points.':(key==='0'?'At zero load the measured voltage peaks near 212 μV.':'At '+select.selectedOptions[0].text+' the peak is lower and occurs at a smaller drive amplitude than at zero load.');
   q('.labchart').setAttribute('aria-label','DC voltage versus AC amplitude, '+select.selectedOptions[0].text+'. '+(dots.checked?'Measured points. ':'')+(lines.checked?'Calculated lines. ':'')+q('#reading').textContent);
 }
 inspect.oninput=choose;
 peak.onclick=()=>{inspect.value=best;choose()};
 select.onchange=show;
 for(const el of [dots,lines])el.onchange=()=>{
   if(!dots.checked&&!lines.checked)(el===dots?lines:dots).checked=true;
   show()
 };
 show();
};
