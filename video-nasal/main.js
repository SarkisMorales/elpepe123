const W=1920,H=1080,out=document.getElementById('c'),X=out.getContext('2d');
const Q=new URLSearchParams(location.search);const SC=+(Q.get('s')||.75);
const G=document.createElement('canvas');G.width=Math.round(W*SC);G.height=Math.round(H*SC);
const gl=G.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});
const P={};
function prog(name){if(P[name])return P[name];const p=gl.createProgram();
 for(const [t,s] of [[gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SHADERS[name]]]){
  const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(name+': '+gl.getShaderInfoLog(h));gl.attachShader(p,h);}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return P[name]=p;}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);

// ---------- utilidades
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)};
const lin=(a,b,x)=>cl((x-a)/(b-a));
const V={add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),mul:(a,s)=>a.map(v=>v*s),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a),mix:(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))};
V.norm=a=>V.mul(a,1/V.len(a));
const rnd=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
function project(cam,p){const f=V.norm(V.sub(cam.ta,cam.ro)),r=V.norm(V.cross([0,1,0],f)),v=V.cross(f,r),d=V.sub(p,cam.ro);
 const z=V.dot(d,f);return {x:W*VW/2+V.dot(d,r)/z*cam.fov*H/2,y:H/2-V.dot(d,v)/z*cam.fov*H/2,z,k:cam.fov*H/2/z};}
let VW=1; // fracción del ancho que ocupa la vista (0.5 = pantalla partida)
function draw3d(name,cam,u={},drops=[]){const p=prog(name),GW=Math.round(G.width*VW);gl.useProgram(p);gl.viewport(0,0,GW,G.height);const L=n=>gl.getUniformLocation(p,n);
 gl.uniform2f(L('uRes'),GW,G.height);gl.uniform3fv(L('uRo'),cam.ro);gl.uniform3fv(L('uTa'),cam.ta);gl.uniform1f(L('uFov'),cam.fov);
 for(const k of ['uT','uSwell','uFilm','uR','uDock','uPress','uBottle','uGlow','uMuc','uMode'])gl.uniform1f(L(k),u[k]??0);
 const a=new Float32Array(128);drops.slice(0,32).forEach((d,i)=>a.set(d,i*4));gl.uniform4fv(L('uDrops'),a);gl.uniform1i(L('uN'),Math.min(32,drops.length));
 gl.enable(gl.SCISSOR_TEST);const n=6;for(let i=0;i<n;i++){const y=Math.floor(G.height*i/n);gl.scissor(0,y,GW,Math.ceil(G.height/n)+1);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush();}
 X.imageSmoothingQuality='high';X.drawImage(G,0,0,GW,G.height,0,0,W*VW,H);}

// ---------- ESCENA 1 y 5: cara
const NOS=[.142,-.20,.60];
function camFace(t){const a=ss(1.5,2.6,t);const ro=[mix(2.0,1.75,lin(0,2,t)),-1.75,mix(5.0,4.7,lin(0,2,t))];
 const m1=[.80,-1.15,2.3];const p=ro.map((v,i)=>{const q=1-a;return q*q*v+2*q*a*m1[i]+a*a*[.20,-.41,.83][i]});
 return {ro:p,ta:V.mix(V.mix([.0,-.30,.4],[.142,-.16,.60],ss(1.5,2.1,t)),[.142,-.10,.58],ss(2.0,2.4,t)),fov:mix(3.7,1.5,ss(1.6,2.45,t))};}
function face(t){const cam=camFace(t);const bottle=mix(2.2,.15,ss(0,.85,t))+ss(1.62,2.05,t)*3.2;const press=ss(.98,1.1,t)-ss(1.5,1.7,t);
 draw3d('FACE',cam,{uBottle:bottle,uPress:press});
 // rocío
 X.save();
 for(let i=0;i<260;i++){const t0=1.04+rnd(i)*.62,q=(t-t0)/(.28+rnd(i+50)*.14);if(q<0||q>1)continue;const an=rnd(i+9)*6.28,w=rnd(i+77)*.115*q;
  const p=[NOS[0]+Math.cos(an)*w+.02,NOS[1]-.15+q*.33,NOS[2]+Math.sin(an)*w];const s=project(cam,p);const al=Math.min(1,q*6)*(1-ss(.45,.95,q));
  X.fillStyle=`rgba(110,225,250,${al*.9})`;X.beginPath();X.arc(s.x,s.y,s.k*(.004+.007*rnd(i+3)),0,7);X.fill();
  const r=s.k*.05,g=X.createRadialGradient(s.x,s.y,0,s.x,s.y,r);g.addColorStop(0,`rgba(90,215,245,${al*.10})`);g.addColorStop(1,'rgba(120,220,255,0)');X.fillStyle=g;X.fillRect(s.x-r,s.y-r,2*r,2*r);}
 X.restore();}
const FRIO=['70,190,255','120,215,255','225,250,255'],CALIDO=['255,140,70','255,185,120','255,240,215'];
function stream(pts,head,tail,w,al,C=FRIO){ // cinta de aire con cola
 const n=pts.length;const A=pts.map((p,i)=>{let q=0,c=0;for(let j=-4;j<=4;j++){const o=pts[i+j];if(o){q+=o.a??1;c++}}return Math.min(p.a??1,q/c)});
 for(const [mw,ma,col] of [[6,.07,C[0]],[2.6,.17,C[1]],[.8,.7,C[2]]]){for(let i=0;i<n-1;i++){const q=(i+.5)/(n-1);if(q>head||q<head-tail)continue;const k=(q-(head-tail))/tail;
  const a=al*Math.pow(Math.sin(Math.PI*k),.8)*ss(0,.22,q)*(1-ss(.9,1,q))*A[i]*ma;if(a<.004)continue;const lw=Math.max(.8,w*pts[i].k*mw*(.3+.7*k));
  const g=X.createLinearGradient(pts[i].x,pts[i].y,pts[i+1].x,pts[i+1].y);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},${a})`);
  X.strokeStyle=g;X.lineWidth=lw;X.beginPath();X.moveTo(pts[i].x,pts[i].y);X.lineTo(pts[i+1].x,pts[i+1].y);X.stroke();}}}
function faceEnd(t){const q=lin(8.7,10,t);const cam={ro:[mix(1.6,1.9,q),-1.6,mix(4.5,5.0,q)],ta:[0,-.34,.4],fov:3.45};draw3d('FACE',cam,{uBottle:9});
 X.save();X.globalCompositeOperation='lighter';X.lineCap='butt';
 for(let i=0;i<60;i++){const sd=i%2?1:-1;const a=rnd(i+5),b=rnd(i+31);const S=[sd*(.1+a*1.1),-.5-b*1.0,1.8+rnd(i+61)*.8],E=[sd*.142,-.12,.60],C=[sd*(.15+a*.12),-.75-b*.2,.9+a*.2];const pts=[];
  for(let j=0;j<=48;j++){const u=j/48,v=1-u;const p=S.map((_,k)=>v*v*S[k]+2*v*u*C[k]+u*u*E[k]);p[0]+=.03*Math.sin(u*7+i)*v;const s=project(cam,p);s.a=1-ss(.93,1,u);pts.push(s);}
  const h=((t-8.7)*.95+i*.618)%1.55;stream(pts,h,.62,.013,.42*ss(8.8,9.2,t));}
 X.restore();}

// ---------- ESCENAS 2 y 4: cavidad (réplica de la SDF para apoyar gotas y ocultar aire)
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const cap=(p,a,b,r)=>{const q=V.sub(p,a),d=V.sub(b,a),h=cl(V.dot(q,d)/V.dot(d,d));return V.len(V.sub(q,V.mul(d,h)))-r};
function cavMap(p,s){const [x,y,z]=p;const sst=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)};
 const w3=.05*Math.sin(z*2.3+y*2)+.035*Math.sin(y*4.7-z*1.7)+.03*Math.sin(z*5.1+x*4);
 const seg=(ax,ay,bx,by,r,t)=>{const dx=bx-ax,dy=by-ay,h=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(x-ax-dx*h,y-ay-dy*h)-mix(r,t,h*h)};
 const e=sst(.2,2.1,z),e2=sst(1,3.1,z),e3=sst(2.6,4.6,z);
 const a=seg(1.32,-.05,mix(1.32,mix(.80,.13,s),e),mix(-.5,-.66,e),.24,mix(.2,mix(.175,.6,s),e)),b=seg(1.32,1.02,mix(1.32,mix(.78,.2,s),e2),mix(.75,.5,e2),.2,mix(.16,mix(.14,.47,s),e2)),c=seg(1.32,1.55,mix(1.32,mix(.7,.4,s),e3),1.2,.15,mix(.1,mix(.1,.26,s),e3));
 const tb=smin(smin(a,b,.09),c,.09);
 const yy=y+sst(6,10,z)*1.5,en=1-sst(-.6,1.4,z);const bx=Math.abs(x-.22)-mix(.92,.85,en)+.62,by=Math.abs(yy-mix(.05,-.2,en))-mix(1.62,.95,en)+.62;
 const w=-(Math.hypot(Math.max(bx,0),Math.max(by,0))+Math.min(Math.max(bx,by),0)-.62);return smin(w,tb,.16)-s*.1*Math.exp(-Math.pow((x+.7)*2.2,2))*sst(.5,2,z)+w3*.8;}
function cast(ro,rd,s,max=12){let t=.05;for(let i=0;i<120;i++){const d=cavMap(V.add(ro,V.mul(rd,t)),s);if(d<.002)return t;t+=d*.6;if(t>max)return max;}return t;}
const camCav=t=>{const dive=ss(4.0,4.75,t);const ro=[-.02+.03*Math.sin(t*1.3),.02+.03*Math.sin(t*1.7),mix(-1.05,-.35,ss(2.3,4.2,t))];const a={ro,ta:[.08,-.02,4],fov:1.25};
 return {ro:V.mix(a.ro,[-.1,-.35,.75],dive),ta:V.mix(a.ta,[.15,-.6,2.4],ss(3.9,4.5,t)),fov:mix(1.25,1.5,dive)};};
const DR=[...Array(26)].map((_,i)=>{const o=[-.02+.12*(rnd(i+1)-.5),-.1+.1*(rnd(i+2)-.5),-1.3];const an=i*2.4,rr=.42*Math.sqrt((i+.5)/26);const rd=V.norm([Math.cos(an)*rr+.05,Math.sin(an)*rr*1.05-.03,1]);
 return {o,rd,t0:2.55+rnd(i+200)*.95,r:.032+.034*rnd(i+300),D:cast(o,rd,1)};});
function cav1(t){const cam=camCav(t);const ds=[];let landed=0;
 for(const d of DR){const v=5.5,q=(t-d.t0)*v;if(q<0)continue;const D=Math.min(q,d.D);const p=V.add(d.o,V.mul(d.rd,D));let r=d.r;if(q>=d.D){landed++;const a=(q-d.D)/v;r*=1+.35*Math.exp(-a*7)*Math.sin(a*26);p[1]-=a*.03;}
  r*=ss(.3,1.0,V.len(V.sub(p,cam.ro)));if(q>=d.D)r=Math.max(r,d.r*.8);ds.push([...p,r]);}
 draw3d('CAVITY',cam,{uSwell:1+.012*Math.sin(t*7),uFilm:.75*ss(2.9,4.4,t),uGlow:.45},ds);}
function cav2(t){const s=1-ss(7.15,8.25,t);const cam={ro:[-.03,.0,mix(-.7,.15,ss(7,8.9,t))],ta:[.1,-.05,4],fov:1.25};
 draw3d('CAVITY',cam,{uSwell:s,uFilm:.5*(1-ss(7.2,8.6,t)),uGlow:0});
 X.save();X.globalCompositeOperation='lighter';
 const A=ss(7.75,8.3,t);if(A>0)for(let i=0;i<64;i++){const x0=-.36+.5*rnd(i+4),y0=-1.15+2.2*rnd(i+14);const pts=[];
  for(let j=0;j<=54;j++){const u=j/54,z=mix(cam.ro[2]+.25,5.5,u*u*.6+u*.4);const e=ss(0,.35,u);
   const p=[x0+.05*e*Math.sin(z*.9+i),y0*.9+.06*e*Math.sin(z*.8+i*2)-ss(5.5,8,z)*.7,z];const c=project(cam,p);
   const v=V.sub(p,cam.ro),L=V.len(v);c.a=(cast(cam.ro,V.mul(v,1/L),s,L)>=L-.05?1:0)*ss(0,.12,u)*(1-.5*u);c.k=Math.min(c.k,900);pts.push(c);}
  const h=((t-7.7)*1.15+i*.618)%1.5;stream(pts,h,.55,.012,.75*A);}
 X.restore();}

// ---------- ESCENA 3: vaso sanguíneo
const Rv=t=>mix(.98,.47,ss(5.85,6.85,t));
function recPos(i,t){const L=.62,id=i-5,x=(id+.5)*L,u=Rv(t);const c=(()=>{const q=cl((u-.45)/.55);return 1-q*q*(3-2*q)})();
 const R=u*(1+.05*Math.sin(x*1.3+.6)+.025*Math.sin(x*2.9))+.27+.07*c+.21;const a=((id%2)+2)%2===0?.18:.62;
 return [x,Math.cos(a)*R+.16*Math.sin(x*.55+.3),-Math.sin(a)*R+.12*Math.cos(x*.4)];}
const dockT=i=>4.95+i*.085;
const camVes=t=>({ro:[mix(-.9,.55,lin(4.5,7.3,t)),mix(1.75,1.2,ss(4.5,6.4,t)),mix(-3.6,-4.4,ss(4.5,5.6,t))],ta:[mix(-.25,.1,lin(4.5,7.3,t)),.12,0],fov:1.75});
function vessel(t){const cam=camVes(t);const ds=[];
 for(let i=0;i<10;i++){const T=recPos(i,t),t1=dockT(i)+.35,q=ss(t1-1.0,t1,t);const S=[T[0]+(rnd(i+5)-.5)*1.6,T[1]+1.9+rnd(i+15),T[2]-.8*rnd(i+25)];const p=V.mix(S,T,q);p[0]+=.12*Math.sin(t*4+i)*(1-q);ds.push([...p,.098]);}
 for(let i=0;i<12;i++){const y=2.6-((t-4.3)*.55+rnd(i+40)*2.2)%2.2;ds.push([(rnd(i+80)-.5)*7,y+.15,(rnd(i+90)-.3)*2.2,.05+.03*rnd(i+60)]);}
 const speed=t=>{let s=0;for(let k=4;k<t;k+=.02)s+=.02*mix(1.35,.5,ss(5.85,6.9,k));return s;};
 draw3d('VESSEL',cam,{uT:speed(t),uR:Rv(t),uDock:lin(dockT(0)+.3,dockT(9)+.42,t),uGlow:.55},ds);
 return cam;}

// ---------- texto
function caption(txt,t,a,b,o={}){const k=ss(a,a+.28,t)*(1-ss(b-.22,b,t));if(k<=0)return;X.save();X.globalAlpha=k;X.font=`${o.w||650} ${o.s||62}px Fig`;X.textAlign='center';X.textBaseline='alphabetic';X.letterSpacing='-0.6px';
 X.shadowColor='rgba(0,0,0,.75)';X.shadowBlur=26;const y=(o.y||968)+(1-ss(a,a+.35,t))*16;
 const parts=txt.split(/(\*[^*]+\*)/).filter(Boolean).map(s=>s[0]=='*'?[s.slice(1,-1),'#7FE9FF']:[s,'#fff']);let w=parts.reduce((s,p)=>s+X.measureText(p[0]).width,0),x=W/2-w/2;X.textAlign='left';
 for(const [s,c] of parts){X.fillStyle=c;X.fillText(s,x,y);x+=X.measureText(s).width;}X.restore();}
function label(txt,cam,p,dx,dy,t,a,b){const k=ss(a,a+.25,t)*(1-ss(b-.2,b,t));if(k<=0)return;const s=project(cam,p);const ex=s.x+dx,ey=s.y+dy;X.save();X.globalAlpha=k;X.shadowColor='rgba(0,0,0,.7)';X.shadowBlur=14;
 X.strokeStyle='#fff';X.lineWidth=3;X.beginPath();X.moveTo(s.x,s.y);X.lineTo(mix(s.x,ex,k),mix(s.y,ey,k));X.stroke();X.fillStyle='#fff';X.beginPath();X.arc(s.x,s.y,7,0,7);X.fill();
 X.font='600 42px Fig';X.textAlign=dx<0?'right':'left';X.textBaseline='middle';X.fillText(txt,ex+(dx<0?-14:14),ey);X.restore();}
function shade(){const g=X.createLinearGradient(0,760,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');X.fillStyle=g;X.fillRect(0,0,W,H);
 const v=X.createRadialGradient(W/2,H/2,500,W/2,H/2,1150);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');X.fillStyle=v;X.fillRect(0,0,W,H);}
function xf(a,b,t,A,B){ // fundido
 if(t<=a){A(t);return}if(t>=b){B(t);return}A(t);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(out,0,0);B(t);X.globalAlpha=1-ss(a,b,t);X.drawImage(c,0,0);X.globalAlpha=1;}

window.frame=async t=>{X.globalAlpha=1;let cam;
 if(t<3.5)xf(2.25,2.6,t,face,cav1);else if(t<5.5)xf(4.45,4.8,t,cav1,t=>{cam=vessel(t)});else if(t<8)xf(7.0,7.3,t,t=>{cam=vessel(t)},cav2);else xf(8.75,9.05,t,cav2,faceEnd);
 {const k=ss(2.12,2.42,t)*(1-ss(2.42,2.8,t));if(k>0){X.fillStyle=`rgba(14,1,2,${k*.8})`;X.fillRect(0,0,W,H);}}
 shade();
 if(cam){label('Receptor',cam,recPos(6,t),150,-120,t,5.05,6.9);label('Vaso sanguíneo',cam,[1.7,-(Rv(t)+.2)*.8-.02,-.4],70,75,t,4.95,6.9);}
 caption('Se aplica el *descongestivo*',t,.25,2.1);
 caption('Tejido hinchado: *no pasa el aire*',t,2.65,4.4);
 caption('El líquido *activa los receptores*',t,4.75,5.95);
 caption('El vaso *se achica* y baja la hinchazón',t,5.98,7.1);
 caption('Se abre el paso: *entra el aire*',t,7.45,8.8);
 caption('*Volvés a respirar*',t,8.95,10.6,{s:74,y:925});
 caption('No lo uses más de 3 días seguidos: puede empeorar la congestión',t,9.0,10.6,{s:38,w:500,y:992});
 return true;};
window.ready=document.fonts.load('600 40px Fig');
