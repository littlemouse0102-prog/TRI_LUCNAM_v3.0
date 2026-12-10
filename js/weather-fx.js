/* Hiệu ứng thời tiết/mùa/ngày lễ: canvas phủ toàn màn hình, không chặn thao tác.
   Nguồn: dự báo Open-Meteo (Lục Nam) → nếu lỗi thì theo mùa. Cài đặt: Giao diện → Hiệu ứng. */
(function () {
"use strict";
if (window.TLN && TLN.fx) return;
window.TLN = window.TLN || {};
const LAT = 21.28, LON = 106.37, CACHE_MIN = 45, BIRTHDAY = "";   // BIRTHDAY dạng "MM-DD" (sinh nhật CLB), để trống = tắt
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[(Math.random()*a.length)|0], TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), ease=t=>t*t*(3-2*t);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDark=()=>getComputedStyle(document.documentElement).colorScheme.indexOf("dark")===0;

let box,cvB,cvF,gB,gF,gradeEl,W=300,H=500,DPR=1,Q=1;
const S={month:12,temp:22,wind:2,hour:10,cond:"cloud",special:"",inten:1,paused:false};
function seasonOf(m){return m>=2&&m<=4?"xuan":m>=5&&m<=8?"he":m>=9&&m<=11?"thu":"dong"}
const SEASON_VI={xuan:"Xuân",he:"Hè",thu:"Thu",dong:"Đông"};
function choose(s){
  const out=[], season=seasonOf(s.month), night=s.hour>=19||s.hour<5, wet=["rain","storm","drizzle"].includes(s.cond);
  if(s.cond==="storm") out.push(["rain-heavy","Dông","Trời dông → mưa to và chớp"],["lightning","Chớp","Đi kèm dông"],["glass","Giọt trên kính","Mưa to"]);
  else if(s.cond==="rain") out.push(["rain","Mưa","Dự báo có mưa"],["glass","Giọt trên kính","Có mưa"]);
  else if(s.cond==="drizzle") out.push(["drizzle","Mưa phùn","Dự báo mưa phùn"],["fog","Sương","Mưa phùn thường có sương"]);
  else if(s.cond==="fog") out.push(["fog","Sương mù","Dự báo sương mù"]);
  if(!wet&&s.cond!=="fog"){
    if(s.temp>=37) out.push(["fire","Lửa nóng","Nhiệt độ "+s.temp+"°C (từ 37°C) → lửa và hơi nóng"]);
    else if(s.temp>=33&&!night) out.push(["sun","Nắng chói","Nhiệt độ "+s.temp+"°C (từ 33°C) → nắng chói"]);
    else if(s.temp<=10) out.push(["snow","Tuyết rơi","Nhiệt độ "+s.temp+"°C (dưới 10°C) → tuyết"+(s.temp<=6?" dày":"")]);
    else if(season==="xuan") out.push(["petals","Cánh hoa","Mùa xuân"],["swallows","Chim én","Mùa xuân, ban ngày"]);
    else if(season==="thu") out.push(["leaves","Lá rơi","Mùa thu"]);
    else if(season==="he"&&!night) out.push(["sun-soft","Nắng nhẹ","Mùa hè, trời đẹp"]);
    else if(season==="dong") out.push(["fog-soft","Sương lạnh","Mùa đông, không quá lạnh"]);
  }
  if(s.wind>=10) out.push(["wind","Gió mạnh","Gió "+s.wind+" m/s → vệt gió, lá và hoa bay nghiêng"]);
  if(night&&!wet&&s.cond!=="fog") out.push(["stars","Sao đêm","Ban đêm, trời quang"]);
  if(s.special==="tet") out.push(["lanterns","Đèn lồng","Dịp Tết"],["fireworks","Pháo hoa","Dịp Tết"],["petals-tet","Hoa đào, mai","Dịp Tết"]);
  if(s.special==="qk") out.push(["flagfx","Cờ nhỏ","Quốc khánh 2/9"],["fireworks","Pháo hoa","Quốc khánh"]);
  if(s.special==="bd") out.push(["confetti-auto","Hoa giấy","Sinh nhật CLB"],["fireworks","Pháo hoa","Sinh nhật CLB"]);
  const seen=new Set(); return out.filter(e=>!seen.has(e[0])&&seen.add(e[0]));
}
function grade(k){ // vignette + ánh màu theo cảnh
  if(k.has("fire")) return "radial-gradient(120% 90% at 50% 100%,rgba(255,90,0,.28),transparent 60%),radial-gradient(140% 120% at 50% 40%,transparent 55%,rgba(60,10,0,.45))";
  if(k.has("sun")||k.has("sun-soft")) return "radial-gradient(90% 60% at 90% 0%,rgba(255,236,170,.35),transparent 60%),radial-gradient(140% 120% at 50% 45%,transparent 60%,rgba(0,20,60,.22))";
  if(k.has("snow")) return "radial-gradient(140% 120% at 50% 40%,transparent 50%,rgba(20,40,90,.35))";
  if(k.has("leaves")) return "radial-gradient(120% 80% at 80% 0%,rgba(255,190,90,.3),transparent 60%),radial-gradient(140% 120% at 50% 40%,transparent 55%,rgba(90,40,0,.3))";
  if(k.has("petals")||k.has("petals-tet")) return "radial-gradient(110% 70% at 20% 0%,rgba(255,255,255,.35),transparent 60%),radial-gradient(140% 120% at 50% 40%,transparent 60%,rgba(120,40,80,.18))";
  if(k.has("rain")||k.has("rain-heavy")||k.has("drizzle")) return "radial-gradient(140% 120% at 50% 40%,transparent 45%,rgba(0,10,30,.4))";
  if(k.has("stars")) return "radial-gradient(140% 120% at 50% 40%,transparent 55%,rgba(0,0,20,.45))";
  return "radial-gradient(140% 120% at 50% 40%,transparent 60%,rgba(0,0,0,.18))";
}

function sprite(w,h,fn){const c=document.createElement("canvas");const sc=2;c.width=w*sc;c.height=h*sc;const g=c.getContext("2d");g.scale(sc,sc);fn(g,w,h);c.w=w;c.h=h;return c;}
function soft(sp){ // bản mờ (bokeh) của sprite: thu nhỏ rồi phóng lại
  const s=Math.max(4,Math.round(sp.width/7)),t=document.createElement("canvas");t.width=s;t.height=Math.round(s*sp.height/sp.width);t.getContext("2d").drawImage(sp,0,0,t.width,t.height);const o=document.createElement("canvas");o.width=sp.width;o.height=sp.height;const g=o.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(t,0,0,o.width,o.height);o.w=sp.w;o.h=sp.h;return o;}
const noise=(t,x)=>(Math.sin(t*.7+x*.013)+Math.sin(t*1.31+x*.021)*.6+Math.sin(t*.37+x*.007)*.8)/2.4;   // -1..1
const gust=(t)=>1+1.4*Math.pow(Math.max(0,Math.sin(t*.45)*Math.sin(t*.17+1)),2);                   // gió giật theo đợt
const windV=()=>S.wind/16;
const DEPTH=[{z:.38,blur:false,a:.5},{z:.68,blur:false,a:.8},{z:1,blur:false,a:1},{z:1.45,blur:true,a:.3}];  // xa → gần (lớp gần nhất bị mờ như ống kính)
const I=()=>[.55,1,1.6][S.inten-1]*Q;
const count=(per)=>Math.max(6,Math.round(W*H/per*I()));

const SPR={};
function sprites(){
  SPR.flake=sprite(32,32,(g)=>{const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.35,"rgba(255,255,255,.75)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,32,32);});
  SPR.crystal=sprite(40,40,(g)=>{g.translate(20,20);g.strokeStyle="rgba(255,255,255,.95)";g.lineWidth=1.4;g.lineCap="round";for(let i=0;i<6;i++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-16);g.moveTo(0,-9);g.lineTo(-4,-13);g.moveTo(0,-9);g.lineTo(4,-13);g.moveTo(0,-5);g.lineTo(-2.5,-8);g.moveTo(0,-5);g.lineTo(2.5,-8);g.stroke();}const r=g.createRadialGradient(0,0,0,0,0,8);r.addColorStop(0,"rgba(255,255,255,.7)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.beginPath();g.arc(0,0,8,0,TAU);g.fill();});
  SPR.glow=(rgb)=>sprite(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,`rgba(${rgb},1)`);r.addColorStop(.3,`rgba(${rgb},.45)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);});
  SPR.ember=SPR.glow("255,150,40"); SPR.spark=SPR.glow("255,236,170");
  SPR.cloud=sprite(256,128,(g)=>{for(let i=0;i<9;i++){const x=40+i*22+rnd(-6,6),y=64+rnd(-12,12),r=rnd(26,46);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(255,255,255,.55)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}});
  SPR.mist=sprite(256,256,(g)=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,"rgba(240,244,248,.9)");r.addColorStop(1,"rgba(240,244,248,0)");g.fillStyle=r;g.fillRect(0,0,256,256);});
  const petal=(a,b,c)=>sprite(28,34,(g)=>{g.translate(14,17);const gr=g.createLinearGradient(0,16,0,-16);gr.addColorStop(0,a);gr.addColorStop(.55,b);gr.addColorStop(1,c);g.fillStyle=gr;g.beginPath();g.moveTo(0,16);g.bezierCurveTo(13,9,12,-11,3.2,-15);g.lineTo(0,-11.5);g.lineTo(-3.2,-15);g.bezierCurveTo(-12,-11,-13,9,0,16);g.fill();g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=.8;g.beginPath();g.moveTo(0,14);g.quadraticCurveTo(1,0,0,-9);g.stroke();});
  SPR.petals=[petal("#e8648d","#ffadc6","#fff1f5"),petal("#f07aa0","#ffc4d6","#ffffff"),petal("#e0507c","#ff9dbb","#ffe4ec")];
  SPR.mai=[petal("#e6a800","#ffd23a","#fff2a8"),petal("#f0b400","#ffdc5a","#fff7c2")];
  const leaf=(a,b,c)=>sprite(34,44,(g)=>{g.translate(17,22);const gr=g.createLinearGradient(-12,0,12,0);gr.addColorStop(0,a);gr.addColorStop(.5,b);gr.addColorStop(1,c);g.fillStyle=gr;g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(16,-9,15,9,0,20);g.bezierCurveTo(-15,9,-16,-9,0,-20);g.fill();g.strokeStyle="rgba(70,28,5,.55)";g.lineWidth=1.1;g.beginPath();g.moveTo(0,-19);g.lineTo(0,21);for(let y=-12;y<=10;y+=7){g.moveTo(0,y);g.lineTo(7,y-5);g.moveTo(0,y);g.lineTo(-7,y-5);}g.stroke();});
  const maple=(a,b)=>sprite(40,40,(g)=>{g.translate(20,22);const gr=g.createRadialGradient(0,0,2,0,0,20);gr.addColorStop(0,b);gr.addColorStop(1,a);g.fillStyle=gr;g.beginPath();const P=[[0,-19],[3,-10],[10,-13],[8,-4],[17,-4],[10,3],[14,10],[4,8],[2,19],[0,15],[-2,19],[-4,8],[-14,10],[-10,3],[-17,-4],[-8,-4],[-10,-13],[-3,-10]];P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.strokeStyle="rgba(80,25,5,.5)";g.lineWidth=1;g.beginPath();g.moveTo(0,17);g.lineTo(0,-8);g.moveTo(0,2);g.lineTo(9,-3);g.moveTo(0,2);g.lineTo(-9,-3);g.stroke();});
  SPR.leaves=[leaf("#b8541b","#e8932f","#f2c14e"),leaf("#9c2f1f","#d4562a","#ee9a3c"),leaf("#a9751a","#dcae35","#f3dd78"),maple("#a82a1c","#e65a2b"),maple("#c47a12","#f1b53a")];
  SPR.drop=sprite(24,32,(g)=>{g.translate(12,17);g.beginPath();g.ellipse(0,0,6,8.5,0,0,TAU);const gr=g.createRadialGradient(-2,-3,1,0,0,9);gr.addColorStop(0,"rgba(255,255,255,.55)");gr.addColorStop(.6,"rgba(190,215,245,.18)");gr.addColorStop(1,"rgba(255,255,255,.55)");g.fillStyle=gr;g.fill();g.strokeStyle="rgba(255,255,255,.45)";g.lineWidth=.9;g.stroke();g.fillStyle="rgba(255,255,255,.85)";g.beginPath();g.ellipse(-2.4,-4,1.6,2.3,-.4,0,TAU);g.fill();});
  // bản mờ cho lớp gần nhất
  SPR.blurFlake=soft(SPR.flake); SPR.blurPetals=SPR.petals.map(soft); SPR.blurMai=SPR.mai.map(soft); SPR.blurLeaves=SPR.leaves.map(soft);
}
const spr=(g,s,x,y,w,h)=>g.drawImage(s,x-w/2,y-h/2,w,h);

/* ---------- Các hiệu ứng ---------- */
function make(id){
  const sys={id,layer:"front",alpha:0,target:1};
  // hạt rơi có chiều sâu: cfg.mk tạo hạt (d = lớp sâu), cfg.upd cập nhật, cfg.draw vẽ
  const depthParts=(n,cfg)=>{const mk=(init,d)=>cfg.mk(init,d||DEPTH[Math.random()<.18?3:(Math.random()*3)|0]);sys.p=Array.from({length:n},()=>mk(true));
    sys.step=(dt,t)=>sys.p.forEach(p=>{if(cfg.upd(p,dt,t))Object.assign(p,mk(false,p.d));});sys.draw=(g,t)=>sys.p.slice().sort((a,b)=>a.d.z-b.d.z).forEach(p=>cfg.draw(g,p,t));};
  switch(id){
  case "snow":{const cold=S.temp<=6?1.45:1;
    depthParts(Math.round(count(5200)*cold),{
      mk:(init,d)=>({d,x:rnd(-20,W+20),y:init?rnd(0,H):rnd(-40,-6),s:rnd(.7,1.3)*d.z,ph:rnd(0,TAU),vy:rnd(26,52)*(.5+d.z*.8),rot:rnd(0,TAU),vr:rnd(-.8,.8),cry:Math.random()<.22&&d.z>=.68}),
      upd:(p,dt,t)=>{p.y+=p.vy*dt;p.x+=(noise(t,p.x)*22*p.d.z+(windV()*95+6)*p.d.z*gust(t)*.7+Math.sin(t*1.1+p.ph)*9*p.d.z)*dt;p.rot+=p.vr*dt;return p.y>H+30||p.x>W+40||p.x<-40;},
      draw:(g,p)=>{g.globalAlpha=p.d.a*(.55+.45*p.s/1.3);const sz=(p.cry?18:11)*p.s*(p.d.blur?2.2:1);
        if(p.cry&&!p.d.blur){g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.drawImage(SPR.crystal,-sz,-sz,sz*2,sz*2);g.restore();}else spr(g,p.d.blur?SPR.blurFlake:SPR.flake,p.x,p.y,sz*1.9,sz*1.9);g.globalAlpha=1;}});
    const base=sys.draw;sys.draw=(g,t)=>{const gr=g.createLinearGradient(0,H,0,H*.82);gr.addColorStop(0,"rgba(235,245,255,.35)");gr.addColorStop(1,"rgba(235,245,255,0)");g.fillStyle=gr;g.fillRect(0,H*.82,W,H*.18);base(g,t);};break;}
  case "petals": case "petals-tet":{const tet=id==="petals-tet",set=tet?SPR.mai.concat(SPR.petals):SPR.petals,bset=tet?SPR.blurMai.concat(SPR.blurPetals):SPR.blurPetals;
    depthParts(count(tet?9500:10500),{
      mk:(init,d)=>({d,x:rnd(-30,W),y:init?rnd(0,H):rnd(-40,-8),k:(Math.random()*set.length)|0,s:rnd(.8,1.25)*d.z,ph:rnd(0,TAU),vy:rnd(20,40)*(.55+d.z*.7),rot:rnd(0,TAU),fl:rnd(0,TAU),vf:rnd(1.2,2.6)}),
      upd:(p,dt,t)=>{p.fl+=p.vf*dt;p.y+=p.vy*dt*(.75+.25*Math.abs(Math.cos(p.fl)));p.x+=(noise(t,p.y*1.3)*30*p.d.z+(windV()*115+10)*p.d.z*gust(t)*.75)*dt;p.rot+=(Math.sin(t*.9+p.ph)*.9)*dt;return p.y>H+30||p.x>W+40||p.x<-50;},
      draw:(g,p)=>{const f=Math.abs(Math.cos(p.fl))*.72+.28,sz=15*p.s*(p.d.blur?1.5:1);g.save();g.translate(p.x,p.y);g.rotate(p.rot+Math.sin(p.fl)*.5);g.scale(f,1);g.globalAlpha=p.d.a*(.7+.3*f);spr(g,(p.d.blur?bset:set)[p.k],0,0,sz*1.25,sz*1.5);g.restore();}});break;}
  case "leaves":
    depthParts(count(10500),{
      mk:(init,d)=>({d,x:rnd(-30,W),y:init?rnd(0,H):rnd(-40,-8),k:(Math.random()*SPR.leaves.length)|0,s:rnd(.8,1.3)*d.z,ph:rnd(0,TAU),vy:rnd(34,70)*(.5+d.z*.7),rot:rnd(0,TAU),fl:rnd(0,TAU),vf:rnd(1.4,3.2),sw:rnd(.8,1.6)}),
      upd:(p,dt,t)=>{p.fl+=p.vf*dt;p.y+=p.vy*dt*(.7+.3*Math.abs(Math.cos(p.fl*.7)));p.x+=(Math.sin(t*p.sw+p.ph)*36*p.d.z+(windV()*180+20)*p.d.z*gust(t))*dt;p.rot+=(Math.cos(t*p.sw+p.ph)*1.3)*dt;return p.y>H+34||p.x>W+50||p.x<-60;},
      draw:(g,p)=>{const f=Math.abs(Math.cos(p.fl))*.65+.35,sz=22*p.s*(p.d.blur?1.4:1);g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.scale(1,f);g.globalAlpha=p.d.a;spr(g,p.d.blur?SPR.blurLeaves[p.k]:SPR.leaves[p.k],0,0,sz,sz*1.25);g.restore();}});
    break;
  case "swallows":{sys.b=Array.from({length:Math.max(2,Math.round(2*I()+1))},(_,i)=>({x:rnd(-W,0),y:rnd(H*.08,H*.36),v:rnd(60,100),ph:rnd(0,TAU),s:rnd(.7,1.25),w:rnd(5,8),glide:rnd(0,TAU)}));
    sys.step=(dt,t)=>sys.b.forEach(b=>{b.x+=b.v*dt;b.y+=(Math.sin(t*.9+b.ph)*16-3)*dt;if(b.x>W+40){b.x=rnd(-240,-40);b.y=rnd(H*.08,H*.36);}});
    sys.draw=(g,t)=>sys.b.forEach(b=>{const burst=Math.sin(t*.6+b.glide)>-.2,f=burst?Math.sin(t*b.w+b.ph):.35,tilt=Math.sin(t*.9+b.ph)*.12;g.save();g.translate(b.x,b.y);g.rotate(tilt);g.scale(b.s,b.s);g.globalAlpha=.9;g.fillStyle="#141c33";g.strokeStyle="#141c33";g.lineCap="round";
      g.beginPath();g.ellipse(0,0,8.5,2.8,0,0,TAU);g.fill();g.beginPath();g.moveTo(-7,0);g.quadraticCurveTo(-13,-1,-19,-5);g.lineTo(-12.5,0);g.lineTo(-19,5);g.quadraticCurveTo(-13,1,-7,0);g.fill();
      g.lineWidth=1.9;g.beginPath();g.moveTo(1,-.5);g.quadraticCurveTo(-2,-9*f-3,-12,-7*f-5);g.moveTo(1,.5);g.quadraticCurveTo(6,-11*f-4,15,-6*f-6);g.stroke();g.restore();});break;}
  case "sun": case "sun-soft":{const softy=id==="sun-soft",a=softy?.55:1;
    sys.mote=Array.from({length:Math.round(36*I())},()=>({x:rnd(W*.3,W),y:rnd(0,H*.75),r:rnd(.8,2.2),ph:rnd(0,TAU),v:rnd(3,9)}));
    sys.clouds=[{x:W*.2,y:H*.1,s:1.2,v:5},{x:W*.7,y:H*.28,s:.9,v:3}];
    sys.step=(dt,t)=>{sys.mote.forEach(m=>{m.x-=m.v*dt*.5;m.y+=Math.sin(t*.5+m.ph)*5*dt;if(m.x<-10){m.x=W+10;m.y=rnd(0,H*.75);}});sys.clouds.forEach(c=>{c.x+=c.v*dt;if(c.x>W+200)c.x=-260*c.s;});};
    sys.draw=(g,t)=>{const sx=W*.9,sy=H*.04;g.save();sys.clouds.forEach(c=>{g.globalAlpha=.55;g.drawImage(SPR.cloud,c.x,c.y,256*c.s,128*c.s);});g.globalAlpha=1;g.globalCompositeOperation="lighter";
      const pulse=.9+.1*Math.sin(t*1.4);let gr=g.createRadialGradient(sx,sy,0,sx,sy,W*1.3*pulse);gr.addColorStop(0,"rgba(255,248,215,"+.95*a+")");gr.addColorStop(.12,"rgba(255,230,150,"+.55*a+")");gr.addColorStop(.4,"rgba(255,205,100,"+.16*a+")");gr.addColorStop(1,"rgba(255,190,80,0)");g.fillStyle=gr;g.fillRect(0,0,W,H);
      g.save();g.translate(sx,sy);g.rotate(t*.03);for(let i=0;i<12;i++){g.rotate(TAU/12);const w=14+10*Math.sin(t*.8+i*1.7);const lg=g.createLinearGradient(0,0,W*1.5,0);lg.addColorStop(0,"rgba(255,244,190,"+.2*a+")");lg.addColorStop(1,"rgba(255,244,190,0)");g.fillStyle=lg;g.beginPath();g.moveTo(0,0);g.lineTo(W*1.5,-w);g.lineTo(W*1.5,w);g.fill();}g.restore();
      const sg=g.createLinearGradient(0,sy,W,sy);sg.addColorStop(0,"rgba(255,235,170,0)");sg.addColorStop(1,"rgba(255,235,170,"+.5*a+")");g.fillStyle=sg;g.fillRect(0,sy-1.5,W,3);   // vệt sáng ngang kiểu ống kính
      if(!softy)for(let i=1;i<=5;i++){const k=i/6,cx=sx+(W*.45-sx)*k*1.7,cy=sy+(H*.6-sy)*k*1.7,r=10+i*8;g.fillStyle=["rgba(255,220,140,.1)","rgba(180,230,255,.08)","rgba(255,200,120,.1)","rgba(200,255,220,.07)","rgba(255,230,160,.09)"][i-1];g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill();}
      sys.mote.forEach(m=>{const tw=.35+.65*Math.abs(Math.sin(t*.9+m.ph));g.globalAlpha=tw*.8*a;spr(g,SPR.spark,m.x,m.y,m.r*9,m.r*9);});g.restore();};
    break;}
  case "fire":{const mk=(init)=>({x:rnd(-10,W+10),y:H+rnd(0,30),vy:rnd(40,140),s:rnd(.35,1),ph:rnd(0,TAU),life:init?rnd(0,1):1,k:Math.random()<.35});
    sys.p=Array.from({length:count(2600)},()=>mk(true));
    sys.step=(dt,t)=>sys.p.forEach(p=>{p.y-=p.vy*dt*(.6+p.life*.6);p.x+=(Math.sin(t*3+p.ph)*26+noise(t,p.x)*14)*dt;p.life-=dt*(p.k?.34:.5);if(p.life<=0||p.y<-20)Object.assign(p,mk(false));});
    sys.draw=(g,t)=>{g.save();g.globalCompositeOperation="lighter";const fl=.85+.15*Math.sin(t*9)*Math.sin(t*3.3);let gr=g.createLinearGradient(0,H,0,H*.55);gr.addColorStop(0,"rgba(255,80,10,"+.55*fl+")");gr.addColorStop(.45,"rgba(255,140,30,"+.2*fl+")");gr.addColorStop(1,"rgba(255,160,40,0)");g.fillStyle=gr;g.fillRect(0,H*.55,W,H*.45);
      sys.p.forEach(p=>{const l=clamp(p.life,0,1);if(p.k){g.globalAlpha=l*.9;spr(g,SPR.spark,p.x,p.y,5+4*p.s,5+4*p.s);}else{g.globalAlpha=l*.6;const sz=(28+54*p.s)*(.4+l);spr(g,SPR.ember,p.x,p.y,sz,sz);}});g.restore();};break;}
  case "rain": case "rain-heavy": case "drizzle":{const heavy=id==="rain-heavy",drz=id==="drizzle";
    const mk=(init,d)=>{d=d||DEPTH[(Math.random()*3)|0];return{d,x:rnd(-60,W+60),y:init?rnd(0,H):rnd(-80,-10),l:(drz?rnd(7,12):rnd(16,34))*d.z,v:(drz?rnd(280,380):rnd(620,980)*(heavy?1.2:1))*(.55+d.z*.6)};};
    sys.p=Array.from({length:Math.round(count(drz?4800:(heavy?2400:3600)))},()=>mk(true));sys.rip=[];
    sys.step=dt=>{const sl=.16+windV()*.5;sys.p.forEach(p=>{p.y+=p.v*dt;p.x+=p.v*dt*sl;if(p.y>H-(1-p.d.z)*H*.28){if(!drz&&p.d.z>.6&&Math.random()<.3)sys.rip.push({x:p.x,y:p.y,r:1,a:.45*p.d.z});Object.assign(p,mk(false,p.d));}});sys.rip.forEach(r=>{r.r+=dt*30;r.a-=dt*1.4;});sys.rip=sys.rip.filter(r=>r.a>0);};
    sys.draw=g=>{const sl=.16+windV()*.5;g.lineCap="round";sys.p.forEach(p=>{const tail=p.l;const lg=g.createLinearGradient(p.x,p.y,p.x+tail*sl,p.y+tail);lg.addColorStop(0,"rgba(215,232,255,.0)");lg.addColorStop(1,"rgba(225,238,255,"+(.2+.4*p.d.z)+")");g.strokeStyle=lg;g.lineWidth=.7+p.d.z*.9;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+tail*sl,p.y+tail);g.stroke();});
      g.lineWidth=1;sys.rip.forEach(r=>{g.strokeStyle="rgba(220,236,255,"+r.a+")";g.beginPath();g.ellipse(r.x,r.y,r.r*2.2,r.r*.7,0,0,TAU);g.stroke();});};break;}
  case "glass":{sys.d=Array.from({length:Math.round(16*I())},()=>({x:rnd(0,W),y:rnd(-H*.1,H),s:rnd(.45,1.15),v:0,wait:rnd(0,3),trail:0,wob:rnd(0,TAU)}));
    sys.step=(dt,t)=>sys.d.forEach(d=>{d.wait-=dt;if(d.wait<=0&&d.v===0){d.v=rnd(30,90)*d.s;d.run=rnd(.5,1.8);}if(d.v>0){d.y+=d.v*dt;d.x+=Math.sin(t*3+d.wob)*5*dt;d.trail+=d.v*dt;d.run-=dt;if(d.run<=0){d.v=0;d.wait=rnd(.8,3.5);}}if(d.y>H+30){d.y=rnd(-60,-10);d.x=rnd(0,W);d.trail=0;d.v=0;}d.trail=Math.max(0,d.trail-dt*14);});
    sys.draw=g=>sys.d.forEach(d=>{if(d.trail>1){const lg=g.createLinearGradient(d.x,d.y-d.trail,d.x,d.y);lg.addColorStop(0,"rgba(255,255,255,0)");lg.addColorStop(1,"rgba(255,255,255,.22)");g.strokeStyle=lg;g.lineWidth=1.6*d.s;g.beginPath();g.moveTo(d.x,d.y-d.trail);g.lineTo(d.x,d.y);g.stroke();}g.globalAlpha=.9;spr(g,SPR.drop,d.x,d.y,14*d.s,19*d.s);g.globalAlpha=1;});break;}
  case "lightning":{sys.t=rnd(1.5,4);sys.flash=0;sys.bolt=null;
    sys.step=dt=>{sys.t-=dt;sys.flash=Math.max(0,sys.flash-dt*2.2);if(sys.t<=0){sys.t=rnd(2.5,6);sys.flash=1;let x=rnd(W*.15,W*.85),y=0;const pts=[[x,y]];while(y<H*rnd(.4,.7)){x+=rnd(-24,24);y+=rnd(12,30);pts.push([x,y]);}sys.bolt=pts;}};
    sys.draw=g=>{if(sys.flash>0){const gr=g.createRadialGradient(W/2,0,0,W/2,0,H);gr.addColorStop(0,"rgba(235,242,255,"+sys.flash*.5+")");gr.addColorStop(1,"rgba(200,220,255,"+sys.flash*.12+")");g.fillStyle=gr;g.fillRect(0,0,W,H);if(sys.bolt&&sys.flash>.4){g.save();g.strokeStyle="rgba(255,255,255,"+sys.flash+")";g.shadowColor="#bcd4ff";g.shadowBlur=16;g.lineWidth=2.2;g.lineJoin="round";g.beginPath();sys.bolt.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();}}};break;}
  case "fog": case "fog-soft":{const softy=id==="fog-soft";sys.p=Array.from({length:softy?7:12},(_,i)=>{const z=[.5,.8,1.15][i%3];return{x:rnd(-100,W),y:rnd(H*.2,H*1.0),r:rnd(W*.5,W*.95)*z,v:rnd(5,14)*z*(i%2?1:-1),a:(softy?.2:.34)*(1.2-z*.4)};});
    sys.step=dt=>sys.p.forEach(p=>{p.x+=p.v*dt;if(p.x>W+p.r)p.x=-p.r;if(p.x<-p.r)p.x=W+p.r;});
    sys.draw=g=>sys.p.forEach(p=>{g.globalAlpha=p.a;g.drawImage(SPR.mist,p.x-p.r,p.y-p.r*.55,p.r*2,p.r*1.1);});break;}
  case "wind":{const mk=(init)=>({x:init?rnd(0,W):-120,y:rnd(0,H),l:rnd(70,190),v:rnd(280,540)*(.5+windV()),a:rnd(.1,.28),c:rnd(-14,14),w:rnd(.8,1.8)});
    sys.p=Array.from({length:Math.round(10*I()+6)},()=>mk(true));sys.step=dt=>sys.p.forEach(p=>{p.x+=p.v*dt;if(p.x>W+40)Object.assign(p,mk(false));});
    sys.draw=g=>{g.lineCap="round";sys.p.forEach(p=>{const lg=g.createLinearGradient(p.x-p.l,p.y,p.x,p.y);lg.addColorStop(0,"rgba(255,255,255,0)");lg.addColorStop(1,"rgba(255,255,255,"+p.a+")");g.strokeStyle=lg;g.lineWidth=p.w;g.beginPath();g.moveTo(p.x-p.l,p.y);g.quadraticCurveTo(p.x-p.l/2,p.y+p.c,p.x,p.y);g.stroke();});};break;}
  case "stars":{sys.layer="back";sys.p=Array.from({length:count(2400)},()=>({x:rnd(0,W),y:rnd(0,H*.75),r:rnd(.5,1.7),ph:rnd(0,TAU),sp:rnd(.8,2.6)}));sys.sh=null;sys.st=rnd(3,6);
    sys.step=dt=>{sys.st-=dt;if(sys.st<=0&&!sys.sh){sys.sh={x:rnd(W*.3,W),y:rnd(0,H*.3),life:1};sys.st=rnd(5,9);}if(sys.sh){sys.sh.x-=330*dt;sys.sh.y+=190*dt;sys.sh.life-=dt*1.4;if(sys.sh.life<=0)sys.sh=null;}};
    sys.draw=(g,t)=>{sys.p.forEach(p=>{g.fillStyle="rgba(255,255,255,"+(.3+.65*Math.abs(Math.sin(t*p.sp+p.ph)))+")";g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();});
      if(sys.sh){const s=sys.sh,lg=g.createLinearGradient(s.x,s.y,s.x+70,s.y-40);lg.addColorStop(0,"rgba(255,255,255,"+s.life+")");lg.addColorStop(1,"rgba(255,255,255,0)");g.strokeStyle=lg;g.lineWidth=1.6;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x+70,s.y-40);g.stroke();}
      const mx=W*.18,my=H*.1,gr=g.createRadialGradient(mx,my,0,mx,my,90);gr.addColorStop(0,"rgba(255,250,215,.5)");gr.addColorStop(1,"rgba(255,250,215,0)");g.fillStyle=gr;g.fillRect(mx-90,my-90,180,180);
      const mg=g.createRadialGradient(mx-4,my-4,2,mx,my,16);mg.addColorStop(0,"#fffbe6");mg.addColorStop(1,"#f0e3b0");g.fillStyle=mg;g.beginPath();g.arc(mx,my,15,0,TAU);g.fill();g.fillStyle="rgba(200,190,150,.35)";[[-4,-3,3],[4,4,2.4],[2,-6,1.6]].forEach(c=>{g.beginPath();g.arc(mx+c[0],my+c[1],c[2],0,TAU);g.fill();});};break;}
  case "lanterns":{const mk=(init)=>({x:rnd(10,W-10),y:init?rnd(0,H):H+rnd(10,60),s:rnd(.7,1.25),vy:rnd(12,28),ph:rnd(0,TAU)});
    sys.p=Array.from({length:Math.round(7*I()+2)},()=>mk(true));sys.step=(dt,t)=>sys.p.forEach(p=>{p.y-=p.vy*dt;p.x+=Math.sin(t*.6+p.ph)*9*dt;if(p.y<-50)Object.assign(p,mk(false));});
    sys.draw=(g,t)=>sys.p.sort((a,b)=>a.s-b.s).forEach(p=>{const s=15*p.s,fl=.85+.15*Math.sin(t*5+p.ph);g.save();g.translate(p.x,p.y);g.rotate(Math.sin(t*.8+p.ph)*.06);
      g.globalCompositeOperation="lighter";let gr=g.createRadialGradient(0,0,0,0,0,s*2.8);gr.addColorStop(0,"rgba(255,130,50,"+.55*fl+")");gr.addColorStop(1,"rgba(255,120,40,0)");g.fillStyle=gr;g.fillRect(-s*2.8,-s*2.8,s*5.6,s*5.6);g.globalCompositeOperation="source-over";
      const bg=g.createRadialGradient(-s*.25,-s*.3,s*.1,0,0,s*1.1);bg.addColorStop(0,"#ff6a4a");bg.addColorStop(1,"#b81414");g.fillStyle=bg;g.beginPath();g.ellipse(0,0,s*.82,s,0,0,TAU);g.fill();
      g.strokeStyle="rgba(255,210,120,.45)";g.lineWidth=1;for(let i=-1;i<=1;i++){g.beginPath();g.ellipse(0,0,s*.82*Math.abs(i)*.5+.01,s,0,0,TAU);g.stroke();}
      g.fillStyle="#f2c14e";g.fillRect(-s*.36,-s*1.1,s*.72,s*.2);g.fillRect(-s*.36,s*.9,s*.72,s*.2);g.strokeStyle="#f2c14e";g.lineWidth=1.4;g.beginPath();g.moveTo(0,s*1.1);g.quadraticCurveTo(Math.sin(t*2+p.ph)*3,s*1.4,0,s*1.8);g.stroke();g.restore();});break;}
  case "fireworks":{sys.p=[];sys.t=.4;
    sys.burst=(x,y)=>{const c=pick([[255,214,102],[255,107,129],[110,200,255],[170,255,170],[255,160,60]]),n=Math.round(54*Math.min(1.4,I())),ring=Math.random()<.4;for(let i=0;i<n;i++){const a=TAU*i/n+rnd(-.03,.03),v=ring?118:rnd(50,150);sys.p.push({x,y,px:x,py:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,c,tw:Math.random()<.3});}};
    sys.step=dt=>{sys.t-=dt;if(sys.t<=0&&!sys.manual){sys.t=rnd(1.1,2.4)/I();sys.burst(rnd(W*.15,W*.85),rnd(H*.12,H*.42));}sys.p.forEach(p=>{p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=85*dt;p.vx*=.986;p.vy*=.99;p.life-=dt*.7;});sys.p=sys.p.filter(p=>p.life>0);};
    sys.draw=g=>{g.save();g.globalCompositeOperation="lighter";g.lineCap="round";sys.p.forEach(p=>{const a=p.life*(p.tw?(.5+.5*Math.random()):1);g.strokeStyle="rgba("+p.c[0]+","+p.c[1]+","+p.c[2]+","+a+")";g.lineWidth=1.8*p.life+.4;g.beginPath();g.moveTo(p.px-p.vx*.02,p.py-p.vy*.02);g.lineTo(p.x,p.y);g.stroke();g.globalAlpha=a*.6;spr(g,SPR.spark,p.x,p.y,7,7);g.globalAlpha=1;});g.restore();};break;}
  case "flagfx":{sys.p=Array.from({length:Math.round(5*I()+2)},()=>({x:rnd(0,W),y:rnd(-H,0),vy:rnd(26,52),ph:rnd(0,TAU),s:rnd(9,13)}));
    sys.step=(dt,t)=>sys.p.forEach(p=>{p.y+=p.vy*dt;p.x+=Math.sin(t+p.ph)*16*dt;if(p.y>H+20){p.y=rnd(-80,-10);p.x=rnd(0,W);}});
    sys.draw=(g,t)=>sys.p.forEach(p=>{g.save();g.translate(p.x,p.y);g.rotate(Math.sin(p.ph+t*.9)*.4);g.fillStyle="#da251d";g.beginPath();g.moveTo(-p.s,-p.s*.6);for(let i=0;i<=8;i++){const x=-p.s+i*p.s/4;g.lineTo(x,-p.s*.6+Math.sin(t*4+i*.9+p.ph)*1.5);}g.lineTo(p.s,p.s*.6);g.lineTo(-p.s,p.s*.6);g.fill();g.fillStyle="#ffd800";g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*TAU/10,r=i%2?p.s*.22:p.s*.5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();g.restore();});break;}
  case "confetti": case "confetti-auto":{const auto=id==="confetti-auto";sys.p=[];const cols=["#ff6b81","#ffd166","#6bc5ff","#7be495","#c792ea","#ff9f43"];
    sys.burst=()=>{for(let i=0;i<Math.round(120*Math.min(1.5,I()));i++){const a=-Math.PI/2+rnd(-.95,.95),v=rnd(260,640);sys.p.push({x:W/2+rnd(-20,20),y:H*.78,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:rnd(0,TAU),vr:rnd(-9,9),w:rnd(5,9),h:rnd(3,6),c:pick(cols),life:1,fl:rnd(0,TAU),vf:rnd(6,12)});}};
    sys.t=0;if(!auto)sys.burst();
    sys.step=dt=>{if(auto){sys.t-=dt;if(sys.t<=0){sys.t=rnd(2.2,3.4);sys.burst();}}sys.p.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;p.vx*=.985;p.vy*=.99;p.rot+=p.vr*dt;p.fl+=p.vf*dt;p.life-=dt*.34;});sys.p=sys.p.filter(p=>p.life>0&&p.y<H+30);sys.done=!auto&&sys.p.length===0;};
    sys.draw=g=>sys.p.forEach(p=>{g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.scale(1,Math.cos(p.fl));g.globalAlpha=Math.min(1,p.life*1.6);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.restore();});break;}
  }
  sys.step=sys.step||(()=>{});sys.draw=sys.draw||(()=>{});
  return sys;
}

/* ---------- Vòng lặp, chuyển cảnh mượt ---------- */
/* ---------- Cấu hình người dùng ---------- */
const PRESETS={
 xuan:{month:3,temp:23,wind:3,cond:"cloud"}, he:{month:7,temp:35,wind:2,cond:"clear"}, nong:{month:6,temp:39,wind:1,cond:"clear"},
 dong:{month:7,temp:28,wind:8,cond:"storm"}, thu:{month:10,temp:24,wind:7,cond:"cloud"}, lanh:{month:1,temp:6,wind:3,cond:"cloud"},
 phun:{month:2,temp:15,wind:2,cond:"drizzle"}, suong:{month:12,temp:13,wind:1,cond:"fog"}, tet:{month:2,temp:16,wind:2,cond:"cloud",special:"tet"},
 qk:{month:9,temp:28,wind:3,cond:"clear",special:"qk"}, bao:{month:10,temp:22,wind:13,cond:"cloud"}
};
const PRESET_NAMES=[["xuan","Xuân · hoa & chim én"],["he","Hè nắng chói"],["nong","Nóng gắt · lửa"],["dong","Dông · mưa to"],["thu","Thu · lá rơi"],["lanh","Đông lạnh · tuyết"],["phun","Mưa phùn"],["suong","Sương mù"],["tet","Tết"],["qk","Quốc khánh 2/9"],["bao","Gió mạnh"]];
let cfg={mode:"auto",inten:2,manual:"xuan"};
try{Object.assign(cfg,JSON.parse(ls.get("tln_fx")||"{}"));}catch(e){}
const saveCfg=()=>ls.set("tln_fx",JSON.stringify(cfg));

/* ---------- Ngày & thời tiết ---------- */
function vnNow(){const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",hourCycle:"h23"}).formatToParts(new Date()),o={};p.forEach(x=>o[x.type]=+x.value);return o;}
function lunar(){try{const p=new Intl.DateTimeFormat("en-u-ca-chinese",{timeZone:"Asia/Ho_Chi_Minh",month:"numeric",day:"numeric"}).formatToParts(new Date()),o={};p.forEach(x=>o[x.type]=x.value);return{m:o.month,d:parseInt(o.day,10)};}catch(e){return null;}}
function special(n){const l=lunar();if(l&&l.m==="1"&&l.d>=1&&l.d<=5)return "tet";if(n.month===9&&n.day>=1&&n.day<=3)return "qk";
  if(BIRTHDAY){const [bm,bd]=BIRTHDAY.split("-").map(Number);if(n.month===bm&&n.day===bd)return "bd";}return "";}
const SEASON_TEMP={xuan:23,he:30,thu:24,dong:16};
function codeToCond(c){if(c>=95)return "storm";if(c>=80&&c<=82)return "rain";if(c>=61&&c<=67)return "rain";if(c>=51&&c<=57)return "drizzle";if(c===45||c===48)return "fog";if(c>=2)return "cloud";return "clear";}
async function weather(){
  try{const c=JSON.parse(ls.get("tln_fx_w")||"null");if(c&&Date.now()-c.t<CACHE_MIN*60000)return c.w;}catch(e){}
  try{const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+LAT+"&longitude="+LON+"&current=temperature_2m,wind_speed_10m,weather_code&wind_speed_unit=ms&timezone=Asia%2FBangkok");
    if(!r.ok)throw 0;const j=(await r.json()).current;const w={temp:Math.round(j.temperature_2m),wind:Math.round(j.wind_speed_10m),cond:codeToCond(j.weather_code)};
    ls.set("tln_fx_w",JSON.stringify({t:Date.now(),w}));return w;}catch(e){
    try{const c=JSON.parse(ls.get("tln_fx_w")||"null");if(c)return c.w;}catch(e2){}return null;}
}
async function compute(){
  const n=vnNow();S.month=n.month;S.hour=n.hour;S.special=special(n);S.inten=cfg.inten;
  const season=seasonOf(n.month);
  if(cfg.mode==="manual"){Object.assign(S,{special:""},PRESETS[cfg.manual]||PRESETS.xuan);return;}
  Object.assign(S,{temp:SEASON_TEMP[season],wind:2,cond:"cloud"});
  if(cfg.mode==="auto"){const w=await weather();if(w)Object.assign(S,w);}
}

/* ---------- Dựng lớp phủ ---------- */
function mountDom(){
  box=document.createElement("div");box.id="tlnFx";box.setAttribute("aria-hidden","true");
  box.style.cssText="position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden";
  box.innerHTML='<div id="tlnFxGrade" style="position:absolute;inset:0;opacity:.55;transition:background .8s"></div><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas><canvas style="position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 1.5px rgba(30,50,90,.35))"></canvas>';
  document.body.appendChild(box);
  gradeEl=box.firstChild;[cvB,cvF]=box.querySelectorAll("canvas");gB=cvB.getContext("2d");gF=cvF.getContext("2d");
}
function size(){W=Math.max(200,innerWidth);H=Math.max(300,innerHeight);DPR=Math.min(2,devicePixelRatio||1);[cvB,cvF].forEach(c=>{c.width=W*DPR;c.height=H*DPR;});gB.setTransform(DPR,0,0,DPR,0,0);gF.setTransform(DPR,0,0,DPR,0,0);}

/* ---------- Vòng lặp & chuyển cảnh ---------- */
let systems=[],dying=[],oneShots=[],last=0,time=0,eff=[],fpsAcc=0,fpsN=0,running=false;
function rebuild(){
  let next=choose(S);if(!isDark())next=next.filter(e=>e[0]!=="stars");else next=next.filter(e=>!["fog","fog-soft","sun","sun-soft"].includes(e[0]));   /* nền đen tuyệt đối: bỏ các lớp sáng/mờ (sương, nắng) */
  const keep=new Set(next.map(e=>e[0]));
  const kept=[];systems.forEach(s=>{if(keep.has(s.id)&&!s.rebuild)kept.push(s);else{s.target=0;dying.push(s);}});
  const have=new Set(kept.map(s=>s.id));next.forEach(e=>{if(!have.has(e[0]))kept.push(make(e[0]));});
  systems=kept;eff=next;gradeEl.style.background=grade(new Set(eff.map(e=>e[0])));gradeEl.style.opacity=isDark()?0:.22;}
function frame(dt){gB.clearRect(0,0,W,H);gF.clearRect(0,0,W,H);
  systems.concat(dying,oneShots).forEach(s=>{s.step(dt,time);s.alpha+=clamp(s.target-s.alpha,-dt/.9,dt/.9);const g=s.layer==="back"?gB:gF;g.save();g.globalAlpha=ease(clamp(s.alpha,0,1));s.draw(g,time);g.restore();});
  dying=dying.filter(s=>s.alpha>.01);oneShots=oneShots.filter(s=>!s.done);}
function loop(ts){if(!running)return;requestAnimationFrame(loop);if(document.hidden){last=ts;return;}const raw=(ts-last)||16;const dt=Math.min(.05,raw/1000);last=ts;time+=dt;frame(dt);
  fpsAcc+=raw;fpsN++;if(fpsN>=90){const avg=fpsAcc/fpsN;fpsAcc=0;fpsN=0;if(avg>26&&Q>.45){Q*=.75;systems.forEach(s=>s.rebuild=true);rebuild();}}}
function start(){if(running)return;running=true;last=performance.now();requestAnimationFrame(loop);}
function stop(){running=false;systems=[];dying=[];if(gB){gB.clearRect(0,0,W,H);gF.clearRect(0,0,W,H);}if(box)box.style.display="none";}

async function apply(){
  if(cfg.mode==="off"||reduce){stop();return;}
  if(!box){mountDom();size();addEventListener("resize",()=>{size();systems.forEach(s=>s.rebuild=true);rebuild();});}
  box.style.display="";await compute();systems.forEach(s=>s.rebuild=true);rebuild();systems.forEach(s=>{if(s.alpha===0)s.alpha=0;});start();
}
function ensureOn(){if(!box||box.style.display==="none"){if(reduce)return false;if(!box){mountDom();size();addEventListener("resize",()=>{size();systems.forEach(s=>s.rebuild=true);rebuild();});}box.style.display="";start();}return true;}

/* 3 thẻ thời tiết: Lục Nam, Hà Nội, Thái Bình (một lần gọi Open-Meteo, lưu 30 phút) */
const CITIES=[["Lục Nam",21.28,106.37],["Hà Nội",21.03,105.85],["Thái Bình",20.45,106.34]];
const COND={clear:["☀️","Trời quang"],cloud:["☁️","Có mây"],fog:["🌫️","Sương mù"],drizzle:["🌦️","Mưa phùn"],rain:["🌧️","Mưa"],storm:["⛈️","Dông"]};
async function cities(){
  try{const c=JSON.parse(ls.get("tln_fx_c3")||"null");if(c&&Date.now()-c.t<30*60000)return c.l;}catch(e){}
  try{
    const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+CITIES.map(c=>c[1]).join(",")+"&longitude="+CITIES.map(c=>c[2]).join(",")+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&wind_speed_unit=ms&timezone=Asia%2FBangkok");
    if(!r.ok)throw 0;let j=await r.json();if(!Array.isArray(j))j=[j];
    const l=j.map((x,i)=>{const k=codeToCond(x.current.weather_code),m=COND[k]||COND.cloud;return{name:CITIES[i][0],temp:Math.round(x.current.temperature_2m),wind:Math.round(x.current.wind_speed_10m*10)/10,hum:Math.round(x.current.relative_humidity_2m),icon:m[0],label:m[1]};});
    ls.set("tln_fx_c3",JSON.stringify({t:Date.now(),l}));return l;
  }catch(e){try{const c=JSON.parse(ls.get("tln_fx_c3")||"null");if(c)return c.l;}catch(e2){}return [];}
}
TLN.fx={
  cities,
  get cfg(){return Object.assign({},cfg);},
  presets:PRESET_NAMES,
  set(p){Object.assign(cfg,p);saveCfg();return apply();},
  /* hiệu ứng ăn mừng: hoa giấy khi lưu buổi tập, pháo hoa khi nhận cúp (hiện cả khi tắt hiệu ứng nền, trừ giảm chuyển động) */
  confetti(){if(!ensureOn())return;const c=make("confetti");c.alpha=1;oneShots.push(c);},
  fireworks(){if(!ensureOn())return;const f=make("fireworks");f.alpha=1;f.manual=true;[[.25,.22],[.7,.18],[.5,.34]].forEach((p,i)=>setTimeout(()=>f.burst(W*p[0],H*p[1]),i*260));
    const e0=f.step,born=performance.now();f.step=(dt,t)=>{e0(dt,t);if(performance.now()-born>3800&&f.p.length===0)f.done=true;};oneShots.push(f);}
};
sprites();
const boot=()=>apply();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
setInterval(()=>{if(cfg.mode==="auto"&&!document.hidden)apply();},CACHE_MIN*60000);
})();
