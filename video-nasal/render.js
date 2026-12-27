// node render.js            -> todos los cuadros
// node render.js still 1.2 5.5 -> cuadros sueltos
// PAGE=tapada.html N=600 para el segundo video; PART=0/2 reparte los cuadros entre procesos
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const dir=__dirname,FPS=30,N=+(process.env.N||300),[PI,PN]=(process.env.PART||'0/1').split('/').map(Number);const OUT=process.env.OUT||path.join(dir,'frames');
(async()=>{fs.mkdirSync(OUT,{recursive:true});
 const srv=http.createServer((q,r)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'font/woff2'});r.end(d)})}).listen(0);
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const still=process.argv[2]==='still';const list=still?process.argv.slice(3).map(Number):[...Array(N)].map((_,i)=>i).filter(i=>i%PN===PI).map(i=>i/FPS);
 const pg=await b.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>{console.error('ERR',e.message);process.exit(1)});pg.setDefaultTimeout(0);
 await pg.goto(`http://localhost:${srv.address().port}/${process.env.PAGE||'index.html'}?s=${process.env.S||.75}`);await pg.evaluate(()=>window.ready);
 for(const t of list){const f=path.join(OUT,still?`s_${t.toFixed(2)}.jpg`:`f_${String(Math.round(t*FPS)).padStart(4,'0')}.jpg`);if(!still&&fs.existsSync(f))continue;const t0=Date.now();
  const d=await pg.evaluate(async t=>{await window.frame(t);return document.getElementById('c').toDataURL('image/jpeg',.97)},t);
  fs.writeFileSync(f+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(f+'.tmp',f);console.log(t.toFixed(2),Date.now()-t0+'ms');}
 await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
