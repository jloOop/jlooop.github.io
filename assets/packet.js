// The 1D detector model, solved in the browser. Same Crank–Nicolson scheme, grid and starting packet as
// examples/run_1d.py in the detection-time repository. tools/check_packet.js compares it with the archived Python runs.
// quick doubles the time step while the handle is moving. The detected share then changes by less than 0.0001.
function packet(kappa,quick){
 const n=400,h=.1,dt=quick?.02:.01,steps=quick?2000:4000,frames=101,every=steps/(frames-1),r=dt/(4*h*h),e=r*kappa*h;
 const F=()=>new Float64Array(n),a=F(),b=F(),yr=F(),yi=F(),cr=F(),ci=F(),mr=F(),mi=F();
 let norm=0;
 for(let i=0;i<n;i++){const z=i*h,g=Math.exp(-((z-10)**2)/9);a[i]=g*Math.cos(z);b[i]=g*Math.sin(z);norm+=g*g}
 norm=1/Math.sqrt(norm*h);for(let i=0;i<n;i++){a[i]*=norm;b[i]*=norm}
 // The implicit matrix is tridiagonal and constant, so it is factored once.
 for(let i=0;i<n;i++){
  const end=i===0||i===n-1;let x=end?1+e:1,y=end?r:2*r;
  if(i){x-=r*ci[i-1];y+=r*cr[i-1]}
  const q=1/(x*x+y*y);mr[i]=x*q;mi[i]=-y*q;cr[i]=r*mi[i];ci[i]=-r*mr[i];
 }
 const rho=new Float32Array(frames*n),left=new Float64Array(frames);let lost=0;
 const save=f=>{let t=0;for(let i=0;i<n;i++){const d=a[i]*a[i]+b[i]*b[i];rho[f*n+i]=d;t+=d}left[f]=t*h};
 save(0);
 for(let j=1;j<=steps;j++){
  const a0=a[0],b0=b[0],a1=a[n-1],b1=b[n-1];let pr=0,pi=0;
  for(let i=0;i<n;i++){
   let x,y;
   if(i===0){x=(1-e)*a[0]+r*(b[0]-b[1]);y=(1-e)*b[0]-r*(a[0]-a[1])}
   else if(i===n-1){x=(1-e)*a[i]+r*(b[i]-b[i-1]);y=(1-e)*b[i]-r*(a[i]-a[i-1])}
   else{x=a[i]+r*(2*b[i]-b[i-1]-b[i+1]);y=b[i]-r*(2*a[i]-a[i-1]-a[i+1])}
   x-=r*pi;y+=r*pr;
   pr=x*mr[i]-y*mi[i];pi=x*mi[i]+y*mr[i];yr[i]=pr;yi[i]=pi;
  }
  a[n-1]=pr;b[n-1]=pi;
  for(let i=n-2;i>=0;i--){const x=a[i+1],y=b[i+1];a[i]=yr[i]-cr[i]*x+ci[i]*y;b[i]=yi[i]-cr[i]*y-ci[i]*x}
  // What the two ends take in this step. Together with the rest it has to stay at one.
  lost+=dt*kappa*(((a0+a[0])**2+(b0+b[0])**2+(a1+a[n-1])**2+(b1+b[n-1])**2)/4);
  if(j%every===0)save(j/every);
 }
 return {rho,left,lost,n,frames};
}

// Density over position (to the right) and time (to the back). 640 × 330 drawing units.
function ridges(canvas,run,kappa,upto=100){
 const W=canvas.clientWidth;if(!W||!canvas.isConnected)return;
 const css=getComputedStyle(canvas),v=k=>css.getPropertyValue(k).trim(),px=Math.min(3,Math.max(1.5,devicePixelRatio*(W<480?1:1.1)))*W/640;
 canvas.width=Math.round(640*px);canvas.height=Math.round(330*px);
 const c=canvas.getContext('2d');c.setTransform(px,0,0,px,0,0);
 const X=(i,f)=>10+478*i/399+134*f/100,Y=(i,f,d=0)=>240+58*i/399-112*f/100-(800*d);
 const bg=v('--bg'),paint=(stops)=>{const g=c.createLinearGradient(X(0,0),0,X(399,100),0);for(const [at,k,al] of stops)g.addColorStop(at,'color-mix(in srgb,'+v(k)+' '+al+'%,transparent)');return g};
 let thin,bold;
 try{thin=paint([[0,'--o1',0],[.16,'--o1',80],[.33,'--o2',83],[.5,'--o3',86],[.68,'--o4',88],[.86,'--o5',90],[1,'--o5',55]]);bold=paint([[0,'--o1',0],[.16,'--o1',100],[.33,'--o2',100],[.5,'--o3',100],[.68,'--o4',100],[.86,'--o5',100],[1,'--o5',70]])}
 catch{thin=bold=v('--o3')}
 c.lineJoin='round';c.lineCap='round';
 // floor
 c.strokeStyle=v('--quiet');c.globalAlpha=.2;c.lineWidth=.6;c.beginPath();
 for(let i=0;i<400;i+=28.5){c.moveTo(X(i,0),Y(i,0));c.lineTo(X(i,100),Y(i,100))}
 c.stroke();c.globalAlpha=1;
 const edge=(i,w)=>{c.beginPath();c.moveTo(X(i,0),Y(i,0));c.lineTo(X(i,100),Y(i,100));c.strokeStyle=v('--edge');c.globalAlpha=.28+.6*Math.min(1,w);c.lineWidth=.8+2.2*Math.min(1,w);c.stroke();c.globalAlpha=1};
 const grip=kappa?Math.log(kappa/.04)/Math.log(1000):0;
 for(let f=100;f>=0;f-=2){
  if(f>upto)continue;
  const line=new Path2D();line.moveTo(X(0,f),Y(0,f,run.rho[f*400]));
  for(let i=1;i<400;i++)line.lineTo(X(i,f),Y(i,f,run.rho[f*400+i]));
  const face=new Path2D(line);face.lineTo(X(399,f),Y(399,f)+1);face.lineTo(X(0,f),Y(0,f)+1);face.closePath();
  c.globalAlpha=.88;c.fillStyle=bg;c.fill(face);c.globalAlpha=1;
  c.strokeStyle=f%10?thin:bold;c.lineWidth=f%10?1.15:1.6;c.stroke(line);
 }
 edge(399,grip);
 c.font='500 '+13*Math.max(1,600/W)+'px "Sofia Sans",Helvetica,Arial,sans-serif';c.fillStyle=v('--muted');c.textAlign='left';
 const near=W<480?12:26;c.fillText('detector',X(399,near)+9*Math.max(1,600/W),Y(399,near)+9*Math.max(1,600/W));
}
