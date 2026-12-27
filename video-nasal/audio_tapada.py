# Sonido sintetizado: respiración libre, virus, latido, hinchazón, nariz tapada. Solo numpy.
import numpy as np, wave, sys
SR=48000; N=SR*20; T=np.arange(N)/SR; R=np.random.default_rng(7); out=np.zeros((N,2))
def ss(a,b,x): q=np.clip((x-a)/(b-a),0,1); return q*q*(3-2*q)
def band(n,lo,hi):
    F=np.fft.rfft(R.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); x=np.fft.irfft(F,n); return x/np.abs(x).max()
def add(x,t,g=1,pan=0):
    i=int(t*SR); n=min(len(x),N-i); out[i:i+n,0]+=x[:n]*g*(1-max(pan,0)); out[i:i+n,1]+=x[:n]*g*(1+min(pan,0))
def tone(f,d,dec,a=.004): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t/dec)*np.minimum(1,t/a)
# colchón armónico: abierto, tenso, y vuelta
for fs,a,b,g in [((98,146.8,196,246.9,293.7),0,5.9,.05),((73.4,110,146.8,174.6),5.4,17.6,.05),((98,146.8,196,246.9),17.2,20.2,.05)]:
    e=ss(a-.01,a+.7,T)*(1-ss(b-.6,b,T))
    for k,f in enumerate(fs):
        for d in(-.3,.3): out[:,0 if d<0 else 1]+=g*e*np.sin(2*np.pi*(f+d)*T+k)*(1+.2*np.sin(2*np.pi*.4*T+k))
def aire(t0,t1,lo,hi,g,pan=0):
    n=int((t1-t0)*SR); t=np.arange(n)/SR; d=t1-t0; add(band(n,lo,hi)*ss(0,.4*d,t)*(1-ss(.65*d,d,t)),t0,g,pan)
def silbido(t0,t1,g,pan=0): # aire que apenas pasa: fino y entrecortado
    n=int((t1-t0)*SR); t=np.arange(n)/SR; d=t1-t0; x=band(n,1900,2500)*(.55+.45*np.sin(2*np.pi*9*t+2*np.sin(2*np.pi*2.3*t)))
    add(x*ss(0,.3*d,t)*(1-ss(.7*d,d,t)),t0,g,pan)
# respiración libre: entra (más aguda) y sale (más grave)
aire(0,1.35,900,5200,.3); aire(1.3,3.5,500,3400,.4); aire(3.6,5.3,220,1500,.42); aire(5.4,7.0,500,3400,.32)
# inmersión
n=int(1.2*SR); t=np.arange(n)/SR; add(band(n,90,700)*ss(0,.75,t)*(1-ss(.8,1.2,t)),.85,.5)
# virus y polen que se pegan
for i in range(12):
    t=np.arange(int(.12*SR))/SR; f=260+260*R.random(); add(np.sin(2*np.pi*(f*t-f*1.2*t*t))*np.exp(-t/.03)*np.minimum(1,t/.002),5.95+i*.095,.13,R.uniform(-.7,.7))
n=int(.9*SR); t=np.arange(n)/SR; add(band(n,120,900)*np.sin(np.pi*t/.9)**2,6.95,.35)
# latido: se vuelve más fuerte
for i,t0 in enumerate(np.arange(7.5,17.2,.85)):
    for d,g in((0,.42),(.2,.27)):
        t=np.arange(int(.3*SR))/SR; add(np.sin(2*np.pi*(46*t+1.6*(1-np.exp(-t*22))))*np.exp(-t/.075)*np.minimum(1,t/.004),t0+d,g*min(1.25,.8+.12*i))
# señales de inflamación
for i,f in enumerate((587,554,523,494,466,440,415,392,370,349)):
    add(tone(f,.45,.11)+.35*tone(1.5*f,.45,.05),7.95+i*.09+.35,.06,-.7+.15*i)
# ensanchamiento del vaso e hinchazón
t=np.arange(int(1.7*SR))/SR; add(np.sin(2*np.pi*np.cumsum(80+70*ss(0,1.6,t))/SR)*np.sin(np.pi*t/1.7)**2,9.15,.15)
t=np.arange(int(3.2*SR))/SR; add(np.sin(2*np.pi*np.cumsum(62+38*ss(0,3,t))/SR)*np.sin(np.pi*t/3.2)**2,11.8,.17)
# el aire se va apagando
aire(11.3,12.8,500,3000,.3); aire(12.9,14.2,220,1100,.15); silbido(12.9,14.2,.07)
silbido(14.95,16.2,.13); silbido(16.3,17.2,.09)
for i in range(7): # moco
    t=np.arange(int(.14*SR))/SR; f=150+110*R.random(); add(np.sin(2*np.pi*(f*t+f*2.2*t*t))*np.exp(-t/.04)*np.minimum(1,t/.004),12.8+i*.33,.12,R.uniform(-.5,.5))
# comparación: libre a la izquierda, tapada a la derecha
aire(17.5,18.7,500,3400,.4,-.75); silbido(17.5,18.7,.07,.8); aire(18.8,19.95,220,1500,.4,-.75); silbido(18.8,19.9,.05,.8)
out*=(ss(0,.15,T)*(1-ss(19.7,20,T)))[:,None]; out=np.tanh(out*1.15); out*=.84/np.abs(out).max()
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
