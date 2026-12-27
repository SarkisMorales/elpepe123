// Tres escenas en ray marching: cara, cavidad nasal y vaso sanguíneo.
const COMMON = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes; uniform vec3 uRo, uTa; uniform float uFov, uT;
uniform float uSwell, uFilm, uR, uDock, uPress, uBottle, uGlow, uMuc, uMode;
uniform vec4 uDrops[32]; uniform int uN;
float h1(float n){return fract(sin(n)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cap2(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r),m=length(p/(r*r));return k*(k-1.)/max(m,1e-4);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float map(vec3 p);
vec3 nrm(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));}
float ao(vec3 p,vec3 n,float s){float o=0.,w=1.;for(int i=1;i<5;i++){float d=s*float(i);o+=(d-map(p+n*d))*w;w*=.6;}return clamp(1.-o/(s*2.6),0.,1.);}
vec3 bump(vec3 p,vec3 n,float f,float a){vec2 e=vec2(.02/f*4.,0);float b=fbm(p*f);
 vec3 g=vec3(fbm((p+e.xyy)*f)-b,fbm((p+e.yxy)*f)-b,fbm((p+e.yyx)*f)-b)/e.x;return normalize(n-a*(g-n*dot(g,n)));}
float box(vec3 r,vec3 d,float w){return smoothstep(w,w*.6,length(cross(r,d)))*step(0.,dot(r,d));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
// virus y polen: esfera con espículas, trazada dentro de su esfera envolvente (uMode 2)
float spk(vec3 q,float pol,out float tip){float d=length(q)-(pol>.5?.74:.64);vec3 n=normalize(q),b=n;float m=-1.;
 for(int k=0;k<34;k++){float y=1.-(float(k)+.5)/17.,a=float(k)*2.39996;vec3 v=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y));float e=dot(n,v);if(e>m){m=e;b=v;}}
 float s=pol>.5?cap2(q,b*.66,b*.97,.13,.015):min(cap(q,b*.6,b*.84,.035),length(q-b*.88)-.095);tip=smoothstep(.05,-.02,s-d);return smin(d,s,.06);}
vec3 virus(vec3 ro,vec3 rd,float t,vec3 col){float best=t;
 for(int i=0;i<uN;i++){vec4 s=uDrops[i];if(s.w<=0.)continue;vec3 o=ro-s.xyz;float b=dot(o,rd),h=b*b-dot(o,o)+s.w*s.w;if(h<=0.)continue;
  h=sqrt(h);float k=(max(-b-h,.02))/s.w,k1=(-b+h)/s.w;if(k*s.w>best)continue;float pol=mod(float(i),2.),tip,d=1.;vec3 q;mat2 A=rot(float(i)*1.7+uT*.5),B=rot(float(i)+uT*.35);
  vec3 O1=o/s.w,D1=rd;O1.xy*=A;D1.xy*=A;O1.yz*=B;D1.yz*=B;
  for(int j=0;j<30;j++){q=O1+D1*k;d=spk(q,pol,tip);if(d<.006||k>k1)break;k+=d*.8;}
  if(d<.02&&k*s.w<best){best=k*s.w;vec2 e=vec2(.01,0);float z;vec3 n=normalize(vec3(spk(q+e.xyy,pol,z)-d,spk(q+e.yxy,pol,z)-d,spk(q+e.yyx,pol,z)-d));
   vec3 l=normalize(vec3(-.3,.75,-.6));l.xy*=A;l.yz*=B;float w=dot(n,l);
   vec3 al=pol>.5?mix(vec3(.95,.58,.06),vec3(1.,.80,.25),tip):mix(vec3(.16,.42,.10),vec3(.75,.88,.18),tip);
   col=al*(smoothstep(-.4,1.,w)*1.5+.16)+pow(max(dot(n,normalize(l-D1)),0.),40.)*.5+pow(1.-max(dot(n,-D1),0.),3.)*al*.7;}}
 return col;}
// gotas del medicamento: esferas analíticas (uMode 1: señales de inflamación, en ámbar)
vec3 drops(vec3 ro,vec3 rd,float t,vec3 col){
 if(uMode>1.5)return virus(ro,rd,t,col);bool am=uMode>.5;vec3 gc=vec3(.05,.55,.75);if(am)gc=gc.zyx;
 float best=t;int id=-1;
 for(int i=0;i<uN;i++){vec4 s=uDrops[i];if(s.w<=0.)continue;vec3 o=ro-s.xyz;float b=dot(o,rd),c=dot(o,o)-s.w*s.w,h=b*b-c;
  float tc=-b;if(tc>0.&&tc<t+s.w){float d2=max(c-b*b+s.w*s.w,0.);col+=gc*uGlow*exp(-d2/(s.w*s.w)*.55)*.35;}
  if(h>0.){float q=-b-sqrt(h);if(q>0.02&&q<best){best=q;id=i;}}}
 if(id>=0){vec4 s=uDrops[id];vec3 n=normalize(ro+rd*best-s.xyz),r=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),2.5);
  vec3 c=mix(vec3(.03,.55,.78),vec3(.02,.28,.6),.5-.5*n.y);
  c+=vec3(.15,.85,.95)*pow(max(dot(n,normalize(rd+vec3(0,-.7,0))),0.),2.)*.7;
  if(am)c=c.zyx*vec3(1.15,.8,1.);c=mix(c,col+(am?vec3(.55,.3,.05):vec3(.05,.4,.55)),.3);c+=f*(am?vec3(1.,.85,.45):vec3(.45,.95,1.))*.8;
  c+=box(r,normalize(vec3(-.5,.8,-.5)),.3)*2.;c+=box(r,normalize(vec3(.7,.3,-.6)),.12)*1.;col=c;}
 return col;}
vec3 scene(vec3 ro,vec3 rd);
void main(){vec2 u=(2.*gl_FragCoord.xy-uRes)/uRes.y;vec3 f=normalize(uTa-uRo),r=normalize(cross(vec3(0,1,0),f)),v=cross(f,r);
 vec3 c=scene(uRo,normalize(f*uFov+r*u.x+v*u.y));c=aces(c);O=vec4(pow(c,vec3(1./2.2)),1);}
`;
const FACE = COMMON + `
float mid;
float map(vec3 p){
 vec3 q=vec3(abs(p.x),p.yz);
 float d=ell(p-vec3(0,.1,-2.05),vec3(1.85,3.0,2.32));
 d=smin(d,ell(q-vec3(.85,.05,-.5),vec3(.7,.75,.68)),.6);             // mejillas
 d=smin(d,ell(p-vec3(0,-.85,-.35),vec3(.85,.62,.72)),.5);            // zona boca
 d=smin(d,ell(p-vec3(0,-1.85,-.35),vec3(.55,.42,.62)),.5);           // mentón
 // labios
 float up=smin(ell(q-vec3(.15,-.765-.16*q.x,.33),vec3(.36,.085,.13)),ell(p-vec3(0,-.80,.345),vec3(.16,.07,.13)),.07);
 float lo=ell(p-vec3(0,-.985+.16*p.x*p.x,.28),vec3(.42,.115,.165));
 d=smin(d,up,.05);d=smin(d,lo,.07);
 d=smax(d,-ell(p-vec3(0,-.872+.05*cos(p.x*9.)*.35+.02*p.x*p.x,.47),vec3(.55,.012,.13)),.05);
 d=smax(d,-cap(p,vec3(0,-.36,.50),vec3(0,-.64,.53),.05),.12);        // surco
 // nariz
 float n=cap2(p,vec3(0,1.25,.16),vec3(0,.2,.74),.17,.19);
 n=smin(n,ell(p-vec3(0,.42,.32),vec3(.36,.75,.34)),.2);
 n=smin(n,ell(p-vec3(0,.05,.85),vec3(.235,.20,.20)),.16);
 n=smin(n,ell(q-vec3(.275,-.03,.52),vec3(.135,.165,.215)),.21);
 n=smin(n,ell(p-vec3(0,-.075,.62),vec3(.26,.12,.30)),.10);
 d=smin(d,n,.16);
 vec3 a=q-vec3(.142,-.19,.60);a.xz*=rot(.42);
 d=smax(d,-ell(a,vec3(.074,.26,.142)),.055);
 d=smax(d,-cap(q,vec3(.13,-.05,.59),vec3(.05,.42,.42),.05),.04);
 d=smin(d,ell(q-vec3(.8,1.05,-.2),vec3(.42,.3,.36)),.2);             // ojos cerrados
 return d;}
float bot(vec3 p,out float m){ // envase
 p-=vec3(.142,-.20,.60);p.x-=0.;p.xz*=1.;p.y+=uBottle;p.xy*=rot(-.13);p.yz*=rot(.16);
 float r=length(p.xz);float pr=uPress*.13;m=0.;
 float noz=max(r-mix(.052,.12,smoothstep(0.,-.75,p.y)),max(p.y,-p.y-.85))-.018;
 float col=max(r-.31,abs(p.y+.86)-.03)-.03;
 noz=smin(noz,col,.07);
 vec3 b=p;b.y-=pr;
 float neck=max(r-.17,abs(b.y+1.12)-.2)-.02;
 float body=max(r-mix(.24,.43,smoothstep(-1.3,-1.62,b.y)),max(b.y+1.3,-b.y-3.4))-.05;
 float d=noz;if(neck<d){d=neck;m=1.;}if(body<d){d=body;m=(b.y<-1.75&&b.y>-2.9)?3.:2.;}return d;}
float allD(vec3 p){float m;return min(map(p),bot(p,m));}
vec3 scene(vec3 ro,vec3 rd){
 vec2 bg=rd.xy;vec3 back=mix(vec3(.02,.075,.11),vec3(.10,.30,.36),exp(-2.2*dot(bg-vec2(-.35,.1),bg-vec2(-.35,.1))*2.));
 float t=.02,d=0.;bool hit=false;for(int i=0;i<130;i++){d=allD(ro+rd*t);if(d<.0006*max(t,.3)){hit=true;break;}t+=d*.8;if(t>14.)break;}
 vec3 col=back;
 if(hit){vec3 p=ro+rd*t;float m;float b=bot(p,m);vec3 L=normalize(vec3(-.55,.75,.8)),K=normalize(vec3(.9,-.35,.55)),R=normalize(vec3(.95,.35,-.5));
  float sh=1.;{float s=.03;for(int i=0;i<28;i++){float h=allD(p+L*s);sh=min(sh,9.*h/s);s+=clamp(h,.03,.3);if(h<.001||s>4.)break;}sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);}
  if(b<map(p)){vec2 e=vec2(.0015,0);float z;vec3 n=normalize(vec3(bot(p+e.xyy,z)-b,bot(p+e.yxy,z)-b,bot(p+e.yyx,z)-b));vec3 r=reflect(rd,n);
   vec3 al=m<.5?vec3(.86,.9,.92):m<1.5?vec3(.6,.68,.72):m<2.5?vec3(.9,.93,.95):vec3(.02,.42,.55);
   col=al*(max(dot(n,L),0.)*sh*vec3(1.0,.95,.88)+vec3(.13,.2,.25)+max(dot(n,K),0.)*vec3(.35,.45,.5));
   col+=box(r,normalize(vec3(-.8,.35,.6)),.24)*.55+pow(1.-max(dot(n,-rd),0.),4.)*vec3(.4,.7,.8)*.7;
   float occ=clamp(map(p)*6.+.35,0.,1.);col*=occ;
  }else{vec3 n=nrm(p,.002);vec3 q=vec3(abs(p.x),p.yz);
   n=bump(p,n,34.,.006);float a=ao(p,n,.07);vec3 r=reflect(rd,n);
   vec3 al=mix(vec3(.80,.47,.35),vec3(.72,.36,.27),fbm(p*3.)*.8);
   al=mix(al,vec3(.80,.27,.21),.55*smoothstep(.45,.05,length(q-vec3(.2,-.05,.7))));  // nariz irritada
   al=mix(al,vec3(.78,.33,.27),.35*smoothstep(.7,.1,length(q-vec3(1.05,-.25,.1))));
   float lip=min(ell(q-vec3(.15,-.765-.16*q.x,.33),vec3(.36,.087,.135)),ell(p-vec3(0,-.985+.16*p.x*p.x,.28),vec3(.42,.117,.17)));
   al=mix(al,vec3(.62,.20,.18),smoothstep(.035,-.0,lip)*.8);
   float w=dot(n,L);vec3 df=vec3(smoothstep(-.35,1.,w),smoothstep(-.12,1.,w),smoothstep(-.05,1.,w));
   df*=mix(vec3(.42,.16,.12),vec3(1),sh);
   col=al*(df*vec3(1.25,1.14,1.02)+vec3(.13,.16,.19)*(.7+.3*n.y)*a+max(dot(n,K),0.)*vec3(.24,.30,.33)*a+pow(max(-n.y,0.),1.)*vec3(.34,.24,.20)*a);
   col*=mix(vec3(.55,.28,.22),vec3(1),a);
   float spec=pow(max(dot(n,normalize(L-rd)),0.),38.)*.32*sh+pow(max(dot(n,normalize(K-rd)),0.),24.)*.1;
   col+=spec*a;col+=pow(1.-max(dot(n,-rd),0.),3.)*max(dot(n,R)+.35,0.)*vec3(.35,.85,1.)*.9*a;
   // interior de la fosa
   vec3 a0=q-vec3(.142,-.19,.60);a0.xz*=rot(.42);vec3 c=q-vec3(.142,-.19,.60);c.xz*=rot(.42);float in_=smoothstep(-.17,-.02,p.y)*smoothstep(1.15,.8,length(c.xz/vec2(.085,.155)));
   col=mix(col,vec3(.20,.025,.022)*(.3+a)*exp(-max(p.y+.17,0.)*13.),min(in_*1.3,1.)*step(p.y,.5)*smoothstep(.0,-.02,ell(a0,vec3(.085,.275,.155))-.012));
   col*=mix(.12,1.,smoothstep(.004,.02,cap(q,vec3(.13,.02,.58),vec3(.05,.42,.42),.05)));
  }}
 return col;}
`;
const CAVITY = COMMON + `
float wob(vec3 p){return .05*sin(p.z*2.3+p.y*2.)+.035*sin(p.y*4.7-p.z*1.7)+.03*sin(p.z*5.1+p.x*4.);}
float seg(vec2 p,vec2 a,vec2 b,float r,float t){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,t,h*h);}
// cornetes: pliegues que nacen de la pared externa y cuelgan hacia el centro
float turb(vec3 p){float s=uSwell;
 float e=smoothstep(.2,2.1,p.z),e2=smoothstep(1.,3.1,p.z),e3=smoothstep(2.6,4.6,p.z);
 float a=seg(p.xy,vec2(1.32,-.05),vec2(mix(1.32,mix(.80,.13,s),e),mix(-.5,-.66,e)),.24,mix(.2,mix(.175,.60,s),e));
 float b=seg(p.xy,vec2(1.32,1.02),vec2(mix(1.32,mix(.78,.20,s),e2),mix(.75,.50,e2)),.2,mix(.16,mix(.14,.47,s),e2));
 float c=seg(p.xy,vec2(1.32,1.55),vec2(mix(1.32,mix(.7,.4,s),e3),1.2),.15,mix(.1,mix(.1,.26,s),e3));
 return smin(smin(a,b,.09),c,.09);}
// moco: película irregular que se acumula + hilos entre las paredes
float muco(vec3 p){return uMuc*smoothstep(.70-.20*uMuc,1.02-.20*uMuc,ns(p*vec3(1.9,1.25,1.5)+vec3(2.,uT*.12,5.))+.25*ns(p*4.1)-.12+.14*smoothstep(.2,-1.2,p.y))*smoothstep(-.1,1.3,p.z);}
float hilo(vec3 p,vec3 a,vec3 b,float sag,float r){float h=clamp((p.x-a.x)/(b.x-a.x),0.,1.);p.y+=sag*4.*h*(1.-h);return cap(p,a,b,r*(.45+2.2*(h-.5)*(h-.5)*4.*.5));}
float hilos(vec3 p){float k=uMuc;return min(min(hilo(p,vec3(-.86,.60,1.75),vec3(.42,.42,2.15),.20,.030*k),hilo(p,vec3(-.86,.16,1.6),vec3(.05,-.42,1.95),.10,.026*k)),
 hilo(p,vec3(-.86,1.0,2.3),vec3(.6,.72,2.7),.24,.032*k));}
float map(vec3 p){
 vec3 q=p;float back=smoothstep(6.,10.,q.z);q.y+=back*1.5;
 float ent=smoothstep(1.4,-.6,q.z);
 vec2 h=mix(vec2(.92,1.62),vec2(.85,.95),ent);vec2 b=abs(q.xy-vec2(.22,mix(.05,-.2,ent)))-h+.62;
 float w=-(length(max(b,0.))+min(max(b.x,b.y),0.)-.62);
 float d=smin(w,turb(p),.16);
 d-=uSwell*.10*exp(-pow((q.x+.7)*2.2,2.))*smoothstep(.5,2.,p.z);
 d+=wob(p)*.8;if(uMuc>.001){d-=.085*muco(p);if(uMuc>.3)d=smin(d,hilos(p)+.05*(1.-smoothstep(.3,.7,uMuc)),.07);}
 return d;}
vec3 scene(vec3 ro,vec3 rd){
 float t=.05,d=0.;for(int i=0;i<150;i++){d=map(ro+rd*t);if(d<.0008*t)break;t+=d*.6;if(t>13.)break;}
 vec3 p=ro+rd*min(t,13.);vec3 n0=nrm(p,.004),n=bump(p,n0,5.,.022);
 float a=ao(p,n0,.1);vec3 lp=ro+vec3(-.25,.45,.1);vec3 l=lp-p;float ld=length(l);l/=ld;
 float s=uSwell;
 float ti=smoothstep(.22,.0,turb(p)+wob(p)*.8);
 vec3 al=mix(vec3(.55,.14,.125),vec3(.66,.22,.19),fbm(p*2.));
 al=mix(al,mix(vec3(.66,.21,.19),vec3(.68,.075,.075),s),ti*.85);
 // capilares
 vec3 vp=p*vec3(2.6,2.6,1.7);vp+=1.1*vec3(ns(p*3.),ns(p*3.+9.),ns(p*3.+5.));
 float ve=1.-smoothstep(.0,.055,abs(ns(vp)-.5));float ve2=1.-smoothstep(0.,.05,abs(ns(vp*2.1+4.)-.5));
 al=mix(al,vec3(.42,.02,.05),(ve*.55+ve2*.28)*mix(.35,1.,s));
 float w=dot(n,l);vec3 df=vec3(smoothstep(-.5,1.,w),smoothstep(-.12,1.,w),smoothstep(-.08,1.,w));
 float att=mix(1.9,2.5,uSwell)/(1.+ld*ld*.20);att*=smoothstep(.0,1.5,ld)*.75+.25;
 vec3 col=al*df*att*vec3(1.,.93,.88);
 col*=mix(vec3(.42,.10,.09),vec3(1),a);
 col+=al*vec3(.10,.03,.035)*a;
 // película del medicamento
 float fm=smoothstep(1.-uFilm*.75,1.-uFilm*.75+.12,fbm(p*2.7+2.)*1.15)*step(.001,uFilm);
 col=mix(col,col*vec3(.6,.95,1.)+vec3(.0,.12,.17)*att*.4,fm*.6);
 // moco: amarillento, translúcido y brillante
 float mu=0.;if(uMuc>.001){mu=smoothstep(.04,.75,muco(p));if(uMuc>.3)mu=max(mu,smoothstep(.05,.0,hilos(p))*smoothstep(.3,.7,uMuc));
  n=normalize(mix(n,n0,mu));vec3 mc=vec3(.60,.74,.22)*(smoothstep(-.6,1.,dot(n,l))*att*.62+.05)*mix(.5,1.,a);float th=pow(1.-max(dot(n,-rd),0.),1.5);col=mix(col,col*vec3(.50,.72,.42)+mc*mix(.38,.60,th),mu*.9);}
 vec3 r=reflect(rd,n);vec3 hh=normalize(l-rd);float nh=max(dot(n,hh),0.);
 float sp=pow(nh,160.)*2.2+pow(nh,28.)*.10;sp*=mix(1.,1.25,fm);sp+=mu*pow(nh,260.)*1.6;sp*=min(att,2.)*.8;float sm=uMode>1.5?.26:.75;sp=sm*sp/(sp+sm);if(mu>0.){vec3 nb=bump(p,n0,2.2,.05);vec3 rb=reflect(rd,nb);sp=mix(sp,.0,mu)+mu*(.55*pow(max(dot(rb,normalize(vec3(-.45,.75,-.35))),0.),26.)+.5*pow(max(dot(rb,normalize(vec3(.5,.55,-.6))),0.),60.)+.22*pow(1.-max(dot(nb,-rd),0.),3.))*min(att,1.3);}
 col+=sp*a*vec3(1.,.94,.92);
 col+=pow(1.-max(dot(n,-rd),0.),3.)*vec3(.55,.16,.15)*att*.16*a;
 // luz al fondo cuando se abre
 float op=1.-s;float fog=1.-exp(-max(t-1.5,0.)*.16);col=mix(col,mix(vec3(.05,.005,.008),vec3(.13,.20,.24),op*op),uMode>1.5?mix(fog*.85,1.,smoothstep(6.5,11.5,t)):fog*.85);
 return drops(ro,rd,t,col);}
`;
const VESSEL = COMMON + `
float rad(float x){return uR*(1.+.05*sin(x*1.3+.6)+.025*sin(x*2.9));}
vec3 bend(vec3 p){p.y-=.16*sin(p.x*.55+.3);p.z-=.12*cos(p.x*.4);return p;}
float rbc(vec3 p,float r){float k=length(p.xz)/r;float th=r*mix(.17,.33,smoothstep(.15,.75,k));vec2 q=vec2(max(length(p.xz)-r*.72,0.),p.y);
 return (length(q*vec2(1,1.))-th*.92)*.8;}
float cells(vec3 p){float d=9.;float R=rad(p.x);float rr=mix(.17,.27,smoothstep(.45,1.,uR));
 for(int i=0;i<7;i++){float fi=float(i);float L=1.5;float x=p.x-uT-fi*L*.43;float id=floor(x/L);float hh=h1(id*7.3+fi*31.7);
  float an=fi*2.4+hh*1.5;float ro=(i==0?0.15:.60)*max(R-.16-rr*.55,.0)*(.75+.35*hh);
  vec3 q=vec3(x-(id+.5)*L-(hh-.5)*.25,p.y-cos(an)*ro,p.z-sin(an)*ro);float g=hh*6.28+uT*(.5+hh);q.xy*=rot(g);q.yz*=rot(hh*4.+uT*.4);
  d=min(d,rbc(q,rr));}
 return d;}
float wall(vec3 p){float R=rad(p.x);float r=length(p.yz);float c=1.-smoothstep(.45,1.,uR);
 float o=r-(R+.23+.07*c+(.028+.03*c)*cos(p.x*15.));float i=R-r;float d=smax(o,i,.05);
 // ventana de corte hacia cámara
 vec3 q=p;q.yz*=rot(-.12);float w=-q.z-.0-0.28*abs(q.y);float cut=smax(w-.12,-(0.)-10.,.1);
 return smax(d,cut,.06);}
float recep(vec3 p,out float gl){float L=.62;float id=clamp(floor(p.x/L),-5.,4.);float x=(id+.5)*L;float R=rad(x)+.27+.07*(1.-smoothstep(.45,1.,uR));
 float a=mod(id,2.)==0.?.18:.62;vec3 q=vec3(p.x-x,p.y,p.z);q.yz*=rot(a);q.y-=R;
 float st=cap(q,vec3(0,-.1,0),vec3(0,.09,0),.034);vec3 c=q-vec3(0,.21,0);float cu=smax(abs(length(c)-.125)-.026,c.y-.02,.03);
 gl=smoothstep(id+5.,id+5.9,uDock*10.);
 return smin(st,cu,.05);}
float map(vec3 p0){vec3 p=bend(p0);float g;float d=min(wall(p),recep(p,g));float r=length(p.yz)-rad(p.x);if(r<.1)d=min(d,cells(p));else d=min(d,r+.02);return d;}
vec3 scene(vec3 ro,vec3 rd){
 // fondo: tejido desenfocado
 vec3 bp=rd*4.+vec3(0,0,uT*.02);float f=fbm(bp*1.2+4.);
 vec3 back=mix(vec3(.10,.012,.03),vec3(.42,.09,.10),smoothstep(.3,.75,f)*.8);back+=vec3(.32,.10,.09)*smoothstep(-.4,.9,rd.y);
 for(int i=0;i<16;i++){float k=float(i);vec2 c=vec2(h1(k*3.1)*3.4-1.7,h1(k*5.7)*2.-1.);float r=.05+.12*h1(k);float dd=length(rd.xy/rd.z-c);back+=vec3(.5,.13,.12)*.12*smoothstep(r,r*.7,dd);}
 float t=1.,d=0.;bool hit=false;for(int i=0;i<120;i++){d=map(ro+rd*t);if(d<.0007*t){hit=true;break;}t+=d*.7;if(t>12.)break;}
 vec3 col=back;if(!hit)t=12.;
 if(hit){vec3 p0=ro+rd*t,p=bend(p0);float g;float dw=wall(p),dr=recep(p,g),dc=length(p.yz)<rad(p.x)+.12?cells(p):9.;
  vec3 n=nrm(p0,.003);float a=ao(p0,n,.07);vec3 L=normalize(vec3(-.45,.85,-.65)),K=normalize(vec3(.8,-.2,-.7));
  vec3 al;float gs=60.,sp=.5;vec3 em=vec3(0);
  if(dc<dw&&dc<dr){al=vec3(.72,.03,.035);gs=45.;sp=.45;}
  else if(dr<dw){if(uMode>.5){al=mix(vec3(.55,.68,.78),vec3(1.,.42,.06),g);em=vec3(.55,.14,.0)*g*.8;}else{al=mix(vec3(.95,.66,.25),vec3(.1,.75,.85),g);em=vec3(.0,.35,.45)*g*.8;}}
  else{float r=length(p.yz)-rad(p.x);float bnd=.5+.5*cos(p.x*15.);
   vec3 mus=mix(vec3(.55,.12,.13),vec3(.86,.36,.31),bnd);vec3 inn=vec3(.50,.06,.07);
   al=mix(inn,mus,smoothstep(.02,.09,r));al=mix(al,vec3(.93,.62,.52),smoothstep(.04,.01,r)*smoothstep(-.02,.005,r)*.7);
   n=bump(p0,n,9.,.02);}
  float w=dot(n,L);vec3 df=vec3(smoothstep(-.45,1.,w),smoothstep(-.12,1.,w),smoothstep(-.1,1.,w));
  col=al*(df*vec3(1.35,1.22,1.15)+vec3(.18,.10,.12)*a+max(dot(n,K),0.)*vec3(.26,.18,.2));col*=mix(vec3(.4,.12,.12),vec3(1),a);
  col+=pow(max(dot(n,normalize(L-rd)),0.),gs)*sp*a+pow(1.-max(dot(n,-rd),0.),3.)*vec3(.9,.32,.28)*.45*a+em;
  col=mix(col,back,smoothstep(5.,10.,t)*.85);}
 return drops(ro,rd,t,col);}
`;
const SHADERS={FACE,CAVITY,VESSEL};
