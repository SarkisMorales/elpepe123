// Segundo video (20 s): cómo se tapa la nariz. Reusa escenas y utilidades de main.js.
// ---------- respiración: caudal con signo (+ entra, - sale)
const BR=[[0,1.0,1],[1.3,3.4,1],[3.6,5.2,-1],[5.4,7.0,1],[11.3,12.7,1],[12.9,14.2,-1],[14.9,17.3,1],[17.5,18.65,1],[18.8,20.3,-1]];
const flow=t=>{for(const [a,b,s] of BR)if(t>=a&&t<=b)return s*ss(a,a+.35,t)*(1-ss(b-.35,b,t));return 0;};
const phase=(()=>{const a=[0,0],T=[[0],[0]];for(let i=1;i<=2100;i++){const f=flow(i/100);a[0]+=Math.max(f,0)/100;a[1]+=Math.max(-f,0)/100;T[0].push(a[0]);T[1].push(a[1]);}
 return (t,d)=>{const q=t*100,i=Math.floor(q);return mix(T[d][i],T[d][i+1],q-i)}})();
// hinchazón, moco y caudal que logra pasar
const swell=t=>1.08*ss(11.2,14.5,t),mucus=t=>ss(12.3,15.1,t),open_=s=>mix(1,.05,ss(.05,.95,s));

// ---------- cavidad con aire
const camIn=(t,k=0)=>({ro:[-.13+.025*Math.sin(t*1.1),.05+.025*Math.sin(t*1.5),mix(-1.0,-.45,ss(1.6,4.5,t))+.25*k],ta:[-.02,.0,4],fov:1.2});
const grad=(p,s)=>{const e=.02,d=cavMap(p,s);return [d,(cavMap([p[0]+e,p[1],p[2]],s)-d)/e,(cavMap([p[0],p[1]+e,p[2]],s)-d)/e]};
function path(i,s,z0){ // línea de corriente que esquiva el tejido; si está cerrado, choca y se enrosca
 const an=i*2.39996,rr=Math.sqrt((i*.618+.13)%1);let x=-.2+Math.cos(an)*rr*.62,y=.0+Math.sin(an)*rr*1.0;const r=rnd(i+400);
 const pasa=i%16===3,cierra=pasa?0:ss(r*.55,r*.55+.45,s),z1=mix(5.8,1.5+.6*r,cierra),pts=[],n=44;
 for(let j=0;j<=n;j++){const u=j/n,z=mix(z0,z1,u*u*.45+u*.55);
  let px=x+.035*Math.sin(z*1.1+y*1.3),py=y+.04*Math.sin(z*.8+x*1.5)-ss(5.5,8,z)*.7;
  if(cierra>0){const q=ss(.62,1,u)*cierra,a=q*4.2*(i%2?1:-1);px+=Math.sin(a)*.17*q;py+=(1-Math.cos(a))*.15*q;}
  let a=1;for(let k=0;k<7;k++){const [d,gx,gy]=grad([px,py,z],s);const m=.11;if(d>m)break;const g=Math.hypot(gx,gy)||1;px+=gx/g*(m-d)*.9;py+=gy/g*(m-d)*.9;if(k===6)a=ss(-.02,.07,d);}
  x=mix(x,px,.3);y=mix(y,py,.3);pts.push([px,py,z,a]);}
 for(let k=0;k<4;k++){const c=pts.map(p=>[p[0],p[1]]);for(let j=1;j<n;j++)for(const m of [0,1])pts[j][m]=(c[j-1][m]+2*c[j][m]+c[j+1][m])/4;}
 pts.pasa=pasa;pts.cierra=cierra;return pts;}
function cinta(P,head,tail,al,C){ // cinta de aire ancha y suave; un solo trazo por tramo de 2 puntos
 const n=P.length;for(const [mw,ma,col] of [[.085,.075,C[0]],[.036,.13,C[1]],[.0085,.42,C[2]]])for(let j=0;j<n-1;j++){const q=(j+.5)/(n-1);if(q>head||q<head-tail)continue;
  const k=(q-(head-tail))/tail,a0=(P[Math.max(0,j-1)].a+P[j].a+P[j+1].a)/3,a=al*Math.pow(Math.sin(Math.PI*k),.8)*a0*ma;if(a<.004)continue;
  X.lineCap='butt';X.lineWidth=Math.max(.8,P[j].k*mw*(.4+.6*k));X.strokeStyle=`rgba(${col},${a})`;X.beginPath();X.moveTo(P[j].x,P[j].y);X.lineTo(P[j+1].x,P[j+1].y);X.stroke();}}
function air(t,cam,s,N=90){const f=flow(t);if(Math.abs(f)<.01)return;const d=f>0?0:1,C=d?CALIDO:FRIO;const vel=mix(1.15,.42,ss(.1,1,s));
 X.save();X.globalCompositeOperation='lighter';
 for(let i=0;i<N;i++){const P3=path(i,s,cam.ro[2]+.42);let P=P3.map(p=>{const c=project(cam,p),v=V.sub(p.slice(0,3),cam.ro),L=V.len(v);c.a=p[3]*(cast(cam.ro,V.mul(v,1/L),s,L)>=L-.06?1:0);c.k=Math.min(c.k,620);return c;});
  if(d)P=P.reverse();const n=P.length;
  // atenuar extremos: cerca de cámara y al fondo
  P.forEach((c,j)=>{const u=d?1-j/(n-1):j/(n-1);c.a*=ss(0,.12,u)*(1-.45*u);});
  // con el paso cerrado solo unas pocas líneas siguen; el resto llega débil y se apaga contra el tejido
  const c0=P3.cierra,al=Math.abs(f)*(P3.pasa?mix(1,.75,ss(.3,1,s)):mix(1,rnd(i+60)<.4?.26:0,c0));if(al<.01)continue;
  const h=(phase(t,d)*vel+rnd(i+700)*1.5)%1.5;cinta(P,h,.62,al,C);
  // motas suaves que marcan la velocidad del aire
  for(let k=0;k<2;k++){const q=((phase(t,d)*vel*1.1+rnd(i*2+k+900))%1),j=q*(n-1),j0=Math.floor(j),A=P[j0],B=P[Math.min(n-1,j0+1)];if(A.a<.05)continue;
   const g=j-j0,x=mix(A.x,B.x,g),y=mix(A.y,B.y,g),R=Math.min(15,A.k*.022)*(.5+.6*rnd(i+k*50)),G=X.createRadialGradient(x,y,0,x,y,R);
   G.addColorStop(0,`rgba(${C[2]},${A.a*al*.9})`);G.addColorStop(.35,`rgba(${C[1]},${A.a*al*.35})`);G.addColorStop(1,`rgba(${C[0]},0)`);X.fillStyle=G;X.fillRect(x-R,y-R,2*R,2*R);}}
 X.restore();}
const VI=[...Array(12)].map((_,i)=>{const o=[-.2+.3*(rnd(i+21)-.5),-.1+.3*(rnd(i+22)-.5),-1.2];const an=i*2.4+.5,rr=.36*Math.sqrt((i+.7)/12);
 return {o,rd:V.norm([Math.cos(an)*rr+.13,Math.sin(an)*rr*1.05,1]),t0:5.3+i*.095,r:.062+.03*rnd(i+23)};});
function cavity(t,s,mu,cam,vir=true){const ds=[];
 if(vir)for(const v of VI){const q=(t-v.t0)*3.6;if(q<0){ds.push([0,0,-9,0]);continue;}const D=cast(v.o,v.rd,s),d=Math.min(q,D-v.r*.55);const p=V.add(v.o,V.mul(v.rd,d));ds.push([...p,v.r*ss(.35,1.0,V.len(V.sub(p,cam.ro)))]);}
 const lat=s>.5?.012*Math.sin(t*7):0;
 draw3d('CAVITY',cam,{uSwell:s+lat,uMuc:mu,uMode:2,uT:t},ds);air(t,cam,s);}
const inside=t=>{const cam=camIn(t),k=ss(7.0,7.65,t);if(k>0&&t<9){cam.ro=V.mix(cam.ro,[-.05,-.2,1.0],k);cam.ta=V.mix(cam.ta,[.35,-.5,2.6],ss(6.9,7.5,t));cam.fov=mix(1.2,1.5,k);}
 cavity(t,t<9?0:swell(t),mucus(t),cam);return cam;};

// ---------- cara
function intro(t){const cam=camFace(t+.76);draw3d('FACE',cam,{uBottle:9});X.save();X.globalCompositeOperation='lighter';
 for(let i=0;i<60;i++){const sd=i%2?1:-1;const a=rnd(i+5),b=rnd(i+31);const S=[sd*(.1+a*1.1),-.5-b*1.0,1.8+rnd(i+61)*.8],E=[sd*.142,-.12,.60],C=[sd*(.15+a*.12),-.75-b*.2,.9+a*.2];const pts=[];
  for(let j=0;j<=48;j++){const u=j/48,v=1-u;const p=S.map((_,k)=>v*v*S[k]+2*v*u*C[k]+u*u*E[k]);p[0]+=.03*Math.sin(u*7+i)*v;const s=project(cam,p);s.k=Math.min(s.k,900);s.a=(1-ss(.93,1,u))*(s.z>.25?1:0);pts.push(s);}
  stream(pts,(t*.95+i*.618)%1.55,.62,.013,.42*(1-ss(1.0,1.35,t)));}
 X.restore();}

// ---------- vaso: las señales de inflamación lo ensanchan
const Rw=t=>mix(.47,1.0,ss(9.15,10.9,t)),dk=i=>7.95+i*.09;
function vessel2(t){const cam={ro:[mix(-.6,.4,lin(7.3,11.7,t)),mix(1.3,1.65,ss(8.6,11,t)),mix(-4.0,-4.5,ss(8.8,11,t))],ta:[mix(-.15,.1,lin(7.3,11.7,t)),.12,0],fov:1.75};const ds=[];
 const rp=(i)=>{const L=.62,id=i-5,x=(id+.5)*L,u=Rw(t),q=cl((u-.45)/.55),c=1-q*q*(3-2*q);const R=u*(1+.05*Math.sin(x*1.3+.6)+.025*Math.sin(x*2.9))+.48+.07*c,a=((id%2)+2)%2===0?.18:.62;
  return [x,Math.cos(a)*R+.16*Math.sin(x*.55+.3),-Math.sin(a)*R+.12*Math.cos(x*.4)];};
 for(let i=0;i<10;i++){const T=rp(i),t1=dk(i)+.35,q=ss(t1-1.0,t1,t);const S=[T[0]+(rnd(i+5)-.5)*1.6,T[1]+1.9+rnd(i+15),T[2]-.8*rnd(i+25)];const p=V.mix(S,T,q);p[0]+=.12*Math.sin(t*4+i)*(1-q);ds.push([...p,.098]);}
 for(let i=0;i<12;i++){const y=2.9-((t-7.2)*.55+rnd(i+40)*2.2)%2.0;ds.push([(rnd(i+80)-.5)*7,y+.15,(rnd(i+90)-.3)*2.2,.05+.03*rnd(i+60)]);}
 let u=0;for(let k=7;k<t;k+=.02)u+=.02*mix(.55,1.5,ss(9.2,10.9,k));
 draw3d('VESSEL',cam,{uT:u,uR:Rw(t),uDock:lin(dk(0)+.3,dk(9)+.42,t),uGlow:.5,uMode:1},ds);cam.rp=rp;return cam;}

// ---------- medidor y pantalla partida
function gauge(x,y,w,v,k){if(k<=0)return;X.save();X.globalAlpha=k;X.shadowColor='rgba(0,0,0,.7)';X.shadowBlur=16;X.fillStyle='#fff';X.font='600 38px Fig';X.textAlign='left';X.textBaseline='alphabetic';X.fillText('Aire que pasa',x,y);
 X.fillStyle='rgba(10,4,6,.55)';X.beginPath();X.roundRect(x,y+20,w,26,13);X.fill();X.shadowBlur=0;
 X.fillStyle=v>.5?'#7FE9FF':v>.2?'#FFC46B':'#FF7A5C';X.beginPath();X.roundRect(x+4,y+24,Math.max(18,(w-8)*v),18,9);X.fill();X.restore();}
function split(t){const mk=(s,mu,x)=>{X.save();X.beginPath();X.rect(x,0,W/2,H);X.clip();X.translate(x,0);VW=.5;const cam=camIn(t);cam.ro=[-.13,.05,-.35+.12*lin(17,20,t)];cam.ta=[-.06,0,4];cam.fov=1.05;cavity(t,s,mu,cam,false);VW=1;X.restore();};
 mk(0,0,0);mk(1.08,1,W/2);X.fillStyle='#fff';X.fillRect(W/2-3,0,6,H);}
function title(txt,cx,t,a){const k=ss(a,a+.3,t);X.save();X.globalAlpha=k;X.font='700 66px Fig';X.fillStyle='#fff';X.textAlign='center';X.shadowColor='rgba(0,0,0,.8)';X.shadowBlur=24;X.fillText(txt,cx,120);X.restore();}

window.frame=async t=>{X.globalAlpha=1;let cam,cc;const ins=t=>{cc=inside(t)},ves=t=>{cam=vessel2(t)};
 if(t<4)xf(1.5,1.85,t,intro,ins);else if(t<9)xf(7.35,7.7,t,ins,ves);else if(t<14)xf(11.15,11.5,t,ves,ins);else xf(17.2,17.5,t,ins,split);
 {const k=ss(1.4,1.68,t)*(1-ss(1.68,2.05,t));if(k>0){X.fillStyle=`rgba(14,1,2,${k*.8})`;X.fillRect(0,0,W,H);}}
 shade();
 if(cc&&t<5.4){label('Cornete',cc,[.42,-.42,2.2],210,60,t,2.3,5.2);label('Tabique',cc,[-.72,.1,1.9],-190,-90,t,2.5,5.2);}
 if(cam){label('Señal de inflamación',cam,cam.rp(6),150,-130,t,8.35,11.2);label('Vaso sanguíneo',cam,[1.7,-(Rw(t)+.2)*.8-.02,-.4],70,75,t,7.8,11.2);}
 const g=t<9?ss(2.0,2.3,t)*(1-ss(7.0,7.3,t)):ss(11.5,11.8,t)*(1-ss(17.15,17.35,t));gauge(90,100,400,open_(t<9?0:swell(t)),g);
 const g2=ss(17.5,17.8,t);gauge(W/4-200,190,400,1,g2);gauge(W*3/4-200,190,400,.05,g2);
 title('Nariz normal',W/4,t,17.4);title('Nariz tapada',W*3/4,t,17.4);
 caption('Así entra el aire en una *nariz normal*',t,.1,1.4);
 caption('Inhalás: el aire *entra libre*',t,1.95,3.5);
 caption('Exhalás: *sale libre*',t,3.6,5.2);
 caption('Llega un *virus*, o algo que te da *alergia*',t,5.3,7.2);
 caption('El cuerpo *da la alarma*: se inflama',t,7.7,9.2);
 caption('Los vasos *se ensanchan* y se llenan de sangre',t,9.23,11.25);
 caption('El tejido *se hincha*…',t,11.6,13.3);
 caption('…se junta *moco* y el paso *se cierra*',t,13.33,14.95);
 caption('Querés inhalar y *casi no pasa aire*',t,14.98,17.25);
 caption('Lo que más tapa es la *hinchazón*, no solo el moco',t,17.6,21);
 return true;};
