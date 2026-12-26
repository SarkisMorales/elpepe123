# Sonido sintetizado: rocío, inmersión, latido, moléculas, aire. Solo numpy.
import numpy as np, wave, sys
SR=48000; N=SR*10; T=np.arange(N)/SR; R=np.random.default_rng(7); out=np.zeros((N,2))
def ss(a,b,x): q=np.clip((x-a)/(b-a),0,1); return q*q*(3-2*q)
def band(n,lo,hi):
    F=np.fft.rfft(R.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); x=np.fft.irfft(F,n); return x/np.abs(x).max()
def add(x,t,g=1,pan=0):
    i=int(t*SR); n=min(len(x),N-i); out[i:i+n,0]+=x[:n]*g*(1-max(pan,0)); out[i:i+n,1]+=x[:n]*g*(1+min(pan,0))
def tone(f,d,dec,a=.004): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t/dec)*np.minimum(1,t/a)
# colchón armónico: tenso al principio, abierto al final
for fs,a,b,g in [((73.4,110,146.8,174.6),0,7.4,.05),((98,146.8,196,246.9,293.7),7.0,10.2,.055)]:
    e=ss(a-.01,a+.7,T)*(1-ss(b-.6,b,T))
    for k,f in enumerate(fs):
        for d in(-.3,.3): out[:,0 if d<0 else 1]+=g*e*np.sin(2*np.pi*(f+d)*T+k)*(1+.2*np.sin(2*np.pi*.4*T+k))
# clic del envase + rocío
add(tone(1900,.05,.008),1.0,.16); add(tone(420,.08,.015),1.0,.2)
n=int(.85*SR); t=np.arange(n)/SR; add(band(n,2500,11000)*ss(0,.03,t)*(1-ss(.5,.85,t)),1.03,.42)
# inmersión
n=int(1.3*SR); t=np.arange(n)/SR; w=band(n,90,700); add(w*ss(0,.85,t)*(1-ss(.85,1.3,t)),1.6,.6); 
t=np.arange(int(.9*SR))/SR; add(np.sin(2*np.pi*(34*t+50*(1-np.exp(-t*5))/5))*np.exp(-t/.25),2.42,.5)
# gotas que caen
for i in range(20):
    t0=2.75+R.random()*1.1; f=700+900*R.random(); t=np.arange(int(.09*SR))/SR
    add(np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t/.022)*np.minimum(1,t/.002),t0,.075,R.uniform(-.7,.7))
# latido
for t0 in(2.75,3.6,4.45,5.3,6.15,6.95):
    for d,g in((0,.55),(.2,.35)):
        t=np.arange(int(.3*SR))/SR; add(np.sin(2*np.pi*(46*t+1.6*(1-np.exp(-t*22))))*np.exp(-t/.075)*np.minimum(1,t/.004),t0+d,g)
n=int(.9*SR); t=np.arange(n)/SR; add(band(n,120,900)*np.sin(np.pi*t/.9)**2,4.2,.35)
# acople molécula-receptor
for i,f in enumerate((587,659,740,880,988,1175,1319,1480,1760,1976)):
    x=tone(f,.5,.12)+.35*tone(2*f,.5,.06); add(x,4.95+i*.085+.35,.06,-.7+.15*i)
# contracción
t=np.arange(int(1.1*SR))/SR; add(np.sin(2*np.pi*np.cumsum(170-85*ss(0,1,t))/SR)*np.sin(np.pi*t/1.1)**2,5.85,.14)
# aire: entra y luego inspiración limpia
n=int(1.7*SR); t=np.arange(n)/SR; add(band(n,350,2600)*ss(0,.6,t)*(1-ss(1.1,1.7,t)),7.6,.34)
n=int(1.15*SR); t=np.arange(n)/SR; add(band(n,900,5200)*ss(0,.7,t)*(1-ss(.8,1.15,t)),8.8,.36)
for i,f in enumerate((587,784,988)): add(tone(f,1.4,.45),8.95+i*.07,.07)
out*=(ss(0,.15,T)*(1-ss(9.75,10,T)))[:,None]; out=np.tanh(out*1.15); out*=.84/np.abs(out).max()
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
