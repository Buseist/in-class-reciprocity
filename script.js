(() => {
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let W, H, dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();

const S = {growth:6, bloom:0, bond:20, gifts:0, droop:0, fed:0, last:performance.now(), idle:0, shown:0};
const parts = [];      // water, light, fertilizer, petals
const flies = [];      // gifts from the plant
const stars = Array.from({length:70},()=>({x:Math.random(),y:Math.random()*.7,r:Math.random()*1.2+.3,p:Math.random()*6}));
const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));

let msgTimer;
function say(t){const b=$('bubble');b.textContent=t;b.style.opacity=1;clearTimeout(msgTimer);msgTimer=setTimeout(()=>b.style.opacity=.0,6000)}

const geo = () => {
  const base = H*0.86, cx = W/2, maxH = Math.min(H*0.5, 440);
  return {base, cx, h: 30 + (S.growth/100)*maxH, pot: Math.min(W,H)*0.07};
};

function spawn(kind, n){
  const g = geo();
  for(let i=0;i<n;i++){
    if(kind==='water') parts.push({k:'w',x:g.cx+(Math.random()-.5)*70,y:g.base-g.h-130-Math.random()*60,vy:3+Math.random()*2,vx:0,life:1});
    if(kind==='light') parts.push({k:'l',x:g.cx+(Math.random()-.5)*160,y:g.base-g.h-150,vy:1+Math.random(),vx:(Math.random()-.5)*.6,life:1});
    if(kind==='feed') parts.push({k:'f',x:g.cx+(Math.random()-.5)*50,y:g.base-g.pot*0.9,vy:-1.2-Math.random(),vx:(Math.random()-.5),life:1});
    if(kind==='petal') parts.push({k:'p',x:g.cx+(Math.random()-.5)*60,y:g.base-g.h,vy:.8+Math.random(),vx:(Math.random()-.5)*2.5,life:1});
  }
}

const act = {
  water(){
    S.growth=clamp(S.growth+4,0,100);S.bond=clamp(S.bond+3,0,100);S.droop=Math.max(0,S.droop-.4);spawn('water',10);
    say(S.growth>=100?'I am fully grown. Now it is my turn.':'Thank you, my roots are drinking.');
  },
  light(){
    if(S.growth<25){spawn('light',6);S.bond=clamp(S.bond+2,0,100);say('I am still too small. Some water would help.');return}
    S.bloom=clamp(S.bloom+.18,0,1);S.bond=clamp(S.bond+4,0,100);spawn('light',12);
    say(S.bloom>=1?'I am in full bloom. I will give you something.':'Your attention helps me open.');
  },
  feed(){
    if(S.fed>1.6){S.droop=clamp(S.droop+.5,0,1);S.bond=clamp(S.bond-8,0,100);spawn('feed',8);say('That was too much, my leaves dropped. Wait a little.');return}
    S.fed+=1;S.growth=clamp(S.growth+10,0,100);S.bond=clamp(S.bond+2,0,100);spawn('feed',14);
    say('Strong fertilizer. But everything has a rhythm.');
  },
  take(){
    const n=Math.floor(S.bloom*S.growth/18);
    if(n<=0){say('There is nothing to pick yet. Give something first.');return}
    S.bloom=0;S.bond=clamp(S.bond-25,0,100);S.droop=clamp(S.droop+.35,0,1);spawn('petal',24);
    say('You took without giving back. My trust dropped.');
  }
};
document.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>{act[b.dataset.a]();S.idle=0}));
addEventListener('keydown',e=>{const m={w:'water',a:'light',s:'feed',d:'take'}[e.key.toLowerCase()];if(m){act[m]();S.idle=0}});

// When the bond is high enough, the plant gives back
function maybeGive(dt){
  S.give=(S.give||0)+dt;
  if(S.bond>=60 && S.growth>=40 && S.give>5 && flies.length<8){
    S.give=0;const g=geo();
    flies.push({x:g.cx,y:g.base-g.h,tx:Math.random()*W*.7+W*.15,ty:Math.random()*H*.3+H*.18,t:0,ph:Math.random()*6,age:0});
    if(S.shown++===0)say('I sent you a gift of light. Tap it to receive it.');
  }
}
function collect(x,y){
  for(let i=flies.length-1;i>=0;i--){const f=flies[i];if(Math.hypot(f.x-x,f.y-y)<34){
    flies.splice(i,1);S.gifts++;S.bond=clamp(S.bond+5,0,100);$('gifts').textContent=S.gifts;
    say(['You received the gift. Now it is your turn.','What is given comes back.','Receiving deserves a thank you too.'][S.gifts%3]);return true}}
  return false;
}
cv.addEventListener('pointerdown',e=>collect(e.clientX,e.clientY));

function drawFlower(x,y,r,open,t){
  const n=8;
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2+t*.3;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle=`hsl(${340+i*3},90%,${72-open*6}%)`;
    ctx.beginPath();ctx.ellipse(r*.9*open+1,0,r*.8*open+1,r*.38*open+1,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle='#ffd37a';ctx.beginPath();ctx.arc(x,y,r*.34+1,0,Math.PI*2);ctx.fill();
}

function draw(now){
  const dt=Math.min((now-S.last)/1000,.1);S.last=now;const t=now/1000;
  S.idle+=dt;S.fed=Math.max(0,S.fed-dt*.25);
  // neglect: bond slowly drops, plant wilts
  if(S.idle>12){S.bond=clamp(S.bond-dt*2,0,100);S.droop=clamp(S.droop+dt*.03,0,.7);if(Math.floor(S.idle)===13&&!S.nag){S.nag=1;say('I am still here. A glance is enough.')}}else S.nag=0;
  S.droop=clamp(S.droop-dt*.02*(S.bond/100),0,1);
  maybeGive(dt);

  const g=geo();
  ctx.clearRect(0,0,W,H);
  const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#050c17');bg.addColorStop(1,'#0c2236');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  for(const s of stars){ctx.globalAlpha=.4+.4*Math.sin(t+s.p);ctx.fillStyle='#cfe3ee';ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r,0,7);ctx.fill()}
  ctx.globalAlpha=1;

  // halo around the plant when the bond is high
  const halo=ctx.createRadialGradient(g.cx,g.base-g.h*.6,10,g.cx,g.base-g.h*.6,260);
  halo.addColorStop(0,`rgba(255,200,140,${.18*S.bond/100})`);halo.addColorStop(1,'rgba(255,200,140,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);

  // stem
  const sway=Math.sin(t*.9)*6*(.4+S.growth/100);
  const lean=S.droop*60;
  const pt=u=>({x:g.cx+Math.sin(u*2.2)*8*u+sway*u*u+lean*u*u,y:g.base-g.pot*.6-(g.h)*u+S.droop*40*u*u});
  ctx.lineCap='round';ctx.strokeStyle=S.droop>.5?'#7d9a5a':'#4fae85';ctx.lineWidth=4+S.growth/30;
  ctx.beginPath();for(let i=0;i<=24;i++){const p=pt(i/24);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke();

  // yapraklar
  const leaves=Math.floor(S.growth/8);
  for(let i=1;i<=leaves;i++){
    const u=i/(leaves+1),p=pt(u),side=i%2?1:-1,size=(16+S.growth*.22)*(1-u*.4);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(side*(.7+S.droop*.8)+Math.sin(t*1.3+i)*.06);
    ctx.fillStyle=S.droop>.5?'#8aa35e':`hsl(${150-u*14},45%,${38+u*8}%)`;
    ctx.beginPath();ctx.ellipse(side*size*.7,0,size*.75,size*.3,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  // flowers
  const count=Math.floor(S.growth/22)+(S.growth>=95?1:0);
  const open=S.bloom;
  if(S.growth>20){
    for(let i=0;i<count;i++){
      const u=1-i*.16,p=pt(Math.max(u,.3));
      const dx=i===0?0:(i%2?1:-1)*(14+i*6),dy=i===0?0:6;
      const r=(10+S.growth*.12)*(i===0?1:.75);
      drawFlower(p.x+dx,p.y+dy,r,.25+open*.75,t+i);
    }
  }

  // pot
  const pw=g.pot*1.4,ph=g.pot;
  ctx.fillStyle='#b8663c';ctx.beginPath();
  ctx.moveTo(g.cx-pw/2,g.base-ph*.6);ctx.lineTo(g.cx+pw/2,g.base-ph*.6);ctx.lineTo(g.cx+pw*.38,g.base+ph*.4);ctx.lineTo(g.cx-pw*.38,g.base+ph*.4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d27a4a';ctx.fillRect(g.cx-pw*.56,g.base-ph*.78,pw*1.12,ph*.22);

  // particles
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.life-=dt*(p.k==='p'?.35:.7);
    if(p.k==='w'&&p.y>g.base-g.h-10)p.life-=.08;
    if(p.k==='p')p.vy+=.03;
    if(p.life<=0){parts.splice(i,1);continue}
    ctx.globalAlpha=clamp(p.life,0,1);
    ctx.fillStyle={w:'#8fd0ff',l:'#ffe7a8',f:'#b8e07a',p:'#ff8fb1'}[p.k];
    ctx.beginPath();ctx.arc(p.x,p.y,p.k==='p'?4:3,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;

  // gift fireflies
  for(const f of flies){
    f.t=Math.min(1,f.t+dt*.5);f.age+=dt;
    const e=1-Math.pow(1-f.t,3);
    f.x=f.x+(f.tx-f.x)*.03*e+Math.sin(t*2+f.ph)*.5;f.y=f.y+(f.ty-f.y)*.03*e+Math.cos(t*1.7+f.ph)*.5;
    const gl=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,26);
    gl.addColorStop(0,'rgba(255,225,150,.95)');gl.addColorStop(1,'rgba(255,225,150,0)');
    ctx.fillStyle=gl;ctx.beginPath();ctx.arc(f.x,f.y,26,0,7);ctx.fill();
  }

  $('gBar').style.width=S.growth+'%';$('bBar').style.width=S.bond+'%';
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
})();
