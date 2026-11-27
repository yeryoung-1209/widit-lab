/* Widit Behavior Lab — kiosk app */
(()=>{
const W=1366,H=1024,D=window.WIDIT;
const $=s=>document.querySelector(s);
const stage=$('#stage');
const DPR=Math.min(2,window.devicePixelRatio||1);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

/* ---------- fit stage ---------- */
let SC=1;
function fit(){SC=Math.min(innerWidth/W,innerHeight/H);stage.style.transform=`scale(${SC}) translate(-50%,-50%)`;stage.style.transformOrigin='0 0';
  stage.style.left='50%';stage.style.top='50%';stage.style.transform=`translate(-50%,-50%) scale(${SC})`;stage.style.transformOrigin='50% 50%';}
addEventListener('resize',fit);fit();
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest('#rScroll,.gbr,textarea'))e.preventDefault();},{passive:false});
function toStage(e){const r=stage.getBoundingClientRect();return{x:(e.clientX-r.left)/SC,y:(e.clientY-r.top)/SC};}
function mkCanvas(c){c.width=W*DPR;c.height=H*DPR;c.style.width=W+'px';c.style.height=H+'px';const x=c.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);return x;}

/* ---------- images ---------- */
const IMG=[...Array(7)].map((_,i)=>{const im=new Image();im.src=`assets/type-${i+1}.png?v=3`;return im;});
const ROBOT='assets/robot.png?v=3';
// alpha masks for dither
const MASK=[];
function buildMask(i){const im=IMG[i];if(!im.complete||!im.naturalWidth)return null;if(MASK[i])return MASK[i];
  const n=120,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.drawImage(im,0,0,n,n);
  const d=x.getImageData(0,0,n,n).data,a=new Float32Array(n*n);for(let k=0;k<n*n;k++)a[k]=d[k*4+3]/255;return MASK[i]={n,a};}

/* ---------- audio (haptic feel) ---------- */
let AC=null,master=null;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.9;
  const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);}catch(e){}}
  if(AC&&AC.state!=='running')AC.resume();return AC;}
let noiseBuf=null;
function noise(){if(noiseBuf)return noiseBuf;const b=AC.createBuffer(1,AC.sampleRate*.05,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return noiseBuf=b;}
function click(vol=.25,freq=3800,dur=.012){if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=noise();
  const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=2.5;const g=AC.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.01);}
function thump(vol=.5){ // 스냅: 맑은 유리 '틱' (드럼 대신)
  if(!AC)return;const t=AC.currentTime;
  [[2637,.09,1],[3951,.06,.5],[5274,.035,.25]].forEach(([f,d,m])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(vol*.14*m,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);});
  click(vol*.3,6000,.006);}

/* 다이얼 디텐트 — 묵직한 기계식 노브 느낌 (고음 노이즈 없이 톤 위주) */
function tick(vol=.1){if(!AC)return;const t=AC.currentTime;const det=1+(Math.random()-.5)*.04;
  const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=1800;
  o.type='triangle';o.frequency.setValueAtTime(620*det,t);o.frequency.exponentialRampToValueAtTime(240*det,t+.022);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+.04);}
function detent(vol=.3){if(!AC)return;const t=AC.currentTime;
  // body
  const b=AC.createOscillator(),bg=AC.createGain();b.type='sine';b.frequency.setValueAtTime(310,t);b.frequency.exponentialRampToValueAtTime(120,t+.05);
  bg.gain.setValueAtTime(vol*.9,t);bg.gain.exponentialRampToValueAtTime(.0001,t+.07);b.connect(bg);bg.connect(master);b.start(t);b.stop(t+.08);
  // latch
  const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;o.type='triangle';
  o.frequency.setValueAtTime(1350,t);o.frequency.exponentialRampToValueAtTime(700,t+.02);g.gain.setValueAtTime(vol*.45,t);g.gain.exponentialRampToValueAtTime(.0001,t+.028);
  o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+.04);
  // soft felt noise (low only)
  const n=AC.createBufferSource();n.buffer=noise();const nf=AC.createBiquadFilter();nf.type='lowpass';nf.frequency.value=900;const ng=AC.createGain();
  ng.gain.setValueAtTime(vol*.35,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.02);n.connect(nf);nf.connect(ng);ng.connect(master);n.start(t);n.stop(t+.03);}

/* 빠른 회전용 사운드: 선택지마다 음이 다른 '통' + 회전 속도에 따라 커지는 바람결 레이어 */
const NOTE=[392,440,523.25,587.33,659.25,783.99,880];
let lastNoteT=0;
function note(i,vol=.16){if(!AC)return;const t=AC.currentTime;const f=NOTE[clamp(i,0,6)];const dense=t-lastNoteT<.09;lastNoteT=t;const v=dense?vol*.6:vol;
  [[f,'sine',1,.32],[f*2,'triangle',.22,.16],[f*3.01,'sine',.08,.09]].forEach(([fr,ty,m,d])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=fr;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*m,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);});
  const b=AC.createOscillator(),bg=AC.createGain();b.type='sine';b.frequency.setValueAtTime(170,t);b.frequency.exponentialRampToValueAtTime(90,t+.06);
  bg.gain.setValueAtTime(v*.8,t);bg.gain.exponentialRampToValueAtTime(.0001,t+.08);b.connect(bg);bg.connect(master);b.start(t);b.stop(t+.1);}
let SPIN=null;
function spinInit(){if(!AC||SPIN)return;const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let l=0;
  for(let i=0;i<len;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6;} // brown-ish noise: 부드러운 바람결
  const n=AC.createBufferSource();n.buffer=buf;n.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.2;bp.frequency.value=400;
  const g=AC.createGain();g.gain.value=0;n.connect(bp);bp.connect(g);g.connect(master);n.start();
  const o=AC.createOscillator(),og=AC.createGain();o.type='sine';o.frequency.value=110;og.gain.value=0;o.connect(og);og.connect(master);o.start();
  SPIN={g,bp,o,og};}
function spinUpdate(speed){if(!AC)return;spinInit();if(!SPIN)return;const t=AC.currentTime;const k=cur==='quiz'?clamp((speed-.6)/10,0,1):0;
  SPIN.g.gain.setTargetAtTime(k*.22,t,.06);SPIN.bp.frequency.setTargetAtTime(300+k*900,t,.08);
  SPIN.og.gain.setTargetAtTime(k*.035,t,.08);SPIN.o.frequency.setTargetAtTime(90+k*120,t,.1);}
function tone(f,dl=0,dur=.5,vol=.12,type='sine'){if(!AC)return;const t=AC.currentTime+dl;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05);}
const chimeStart=()=>{tone(523.25,0,.6,.1);tone(783.99,.07,.7,.09);tone(1046.5,.14,.9,.07);};
const chimeNext=()=>{tone(880,0,.25,.07);tone(1318.5,.05,.35,.06);};
const chimeDone=()=>{[659.25,783.99,987.77,1318.5].forEach((f,i)=>tone(f,i*.09,1.1,.07));};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* ---------- screens ---------- */
let cur='start';
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));cur=id;}

/* ================= START ================= */
const sc=mkCanvas($('#startCanvas'));
let sObj=0,sPrev=6,sT0=performance.now(),touchX=0,touchY=0;
const CYC=5200,SWEEP=2300;
const lv=[...Array(11)].map(()=>Math.random());
function drawStart(now){
  const t=now-sT0,ph=t%CYC,k=Math.floor(t/CYC);
  if(k!==sObj%7+0&&false){}
  const idx=k%7,prev=(k+6)%7;
  if(idx!==sObj){sObj=idx;$('#objN').textContent=String(idx+1).padStart(2,'0');$('#objName').textContent=D.TYPES[idx].name;
    const v=D.TYPES[idx].v;$('#hudData').innerHTML=`<span>PRC ${(v[0]/100).toFixed(2)}</span><span>BRD ${(v[1]/100).toFixed(2)}</span><span>REV ${(v[3]/100).toFixed(2)}</span>`;}
  sc.clearRect(0,0,W,H);
  const cx=W/2+touchX*18,cy=488+Math.sin(now/900)*8+touchY*12,S=430;
  const x0=cx-S/2,y0=cy-S/2;
  // sweep position
  const sp=clamp(ph/SWEEP,0,1),e=ease(sp);
  const bandH=86,by=lerp(y0-bandH-20,y0+S+20,e);
  const sweeping=sp<1;
  // objects
  const drawImg=(i,clipTop,clipBot)=>{const im=IMG[i];if(!im.complete||!im.naturalWidth)return;sc.save();sc.beginPath();sc.rect(0,clipTop,W,clipBot-clipTop);sc.clip();
    sc.drawImage(im,x0,y0,S,S);sc.restore();};
  if(sweeping){drawImg(idx,0,by);drawImg(prev,by+bandH,H);}else drawImg(idx,0,H);
  // band
  if(sweeping){
    const bw=440;sc.fillStyle='rgba(248,250,255,.88)';sc.fillRect(cx-bw/2,by,bw,bandH);
    // dither dots from both masks
    const mA=buildMask(idx),mB=buildMask(prev);
    sc.fillStyle='#fff';
    for(let yy=by+2;yy<by+bandH-2;yy+=4){for(let xx=cx-bw/2+2;xx<cx+bw/2;xx+=4){
      const u=(xx-x0)/S,v=(yy-y0)/S;let a=0;
      if(u>=0&&u<1&&v>=0&&v<1){const mm=(yy-by)/bandH<.5?mB:mA;if(mm){a=mm.a[(v*mm.n|0)*mm.n+(u*mm.n|0)];}}
      const r=Math.random();
      if(a>.3){sc.fillStyle=r<.5?'rgba(60,100,255,.9)':'rgba(140,170,255,.8)';if(r<.75)sc.fillRect(xx,yy,2,2);}
      else if(r<.035){sc.fillStyle='rgba(89,128,242,.5)';sc.fillRect(xx,yy,1.5,1.5);}
    }}
    sc.strokeStyle='rgba(89,128,242,.75)';sc.lineWidth=1;
    sc.beginPath();sc.moveTo(cx-280,by+.5);sc.lineTo(cx+280,by+.5);sc.moveTo(cx-280,by+bandH-.5);sc.lineTo(cx+280,by+bandH-.5);sc.stroke();
    // small brackets
    sc.fillStyle='rgba(36,71,245,.9)';sc.fillRect(cx-280,by-3,6,6);sc.fillRect(cx+274,by+bandH-3,6,6);
  }
  // scan pct
  const pct=sweeping?Math.round(e*100):100;$('#scanPct').textContent=pct+'%';$('#scanBar').style.width=pct+'%';
  // top arc ticks
  const ac=W/2,ay=1120,ar=850;sc.strokeStyle='rgba(89,128,242,.75)';sc.lineWidth=1.5;
  const off=Math.sin(now/1600)*1.6;
  for(let d=-19;d<=19;d+=3.8){const a=(d+off)*Math.PI/180;const g=Math.exp(-(d*d)/220);const r1=ar,r2=ar+10+g*10;
    sc.beginPath();sc.moveTo(ac+Math.sin(a)*r1,ay-Math.cos(a)*r1);sc.lineTo(ac+Math.sin(a)*r2,ay-Math.cos(a)*r2);sc.stroke();}
  const ty=ay-ar-30;sc.fillStyle='rgba(89,128,242,.95)';sc.beginPath();sc.moveTo(W/2-9,ty-6);sc.lineTo(W/2+9,ty-6);sc.lineTo(W/2,ty+6);sc.fill();
  sc.strokeStyle='rgba(89,128,242,.8)';sc.lineWidth=1.5;sc.beginPath();sc.roundRect(W/2-18,ty+18,36,10,5);sc.stroke();
  // side triangles on arc
  [-1,1].forEach(s=>{const a=s*(9+off)*Math.PI/180,r=ar+14;const px=ac+Math.sin(a)*r,py=ay-Math.cos(a)*r;sc.save();sc.translate(px,py);sc.rotate(a);
    sc.beginPath();sc.moveTo(-s*7,0);sc.lineTo(s*7,-7);sc.lineTo(s*7,7);sc.closePath();sc.stroke();sc.restore();});
  // left scale
  sc.strokeStyle='rgba(89,128,242,.6)';sc.lineWidth=1;
  for(let i=0;i<21;i++){const y=390+i*19.5;const L=i%4===0?24:14;sc.beginPath();sc.moveTo(88,y);sc.lineTo(88+L,y);sc.stroke();}
  const my=490+Math.sin(now/1300)*90;sc.beginPath();sc.moveTo(144,my);sc.lineTo(156,my-7);sc.lineTo(156,my+7);sc.closePath();sc.stroke();
  // right levels
  for(let i=0;i<11;i++){lv[i]+= (Math.random()-.5)*.08;lv[i]=clamp(lv[i],.2,1);const y=506+i*18;const L=30+lv[i]*40;
    sc.fillStyle='rgba(89,128,242,.75)';sc.fillRect(W-88-70,y,L,1.5);}
}

/* ================= DIAL / QUESTIONS ================= */
const dc=mkCanvas($('#dialCanvas'));
const R=900,CX=W/2,CY=H+596,SP=12*Math.PI/180,TOP=CY-R;
const ARC=R*SP; // px per option
let qi=0,answers=[],p=3,v=0,drag=null,target=null,settled=true,lastTickK=null,lastIntK=null,lastSnd=0;
let flash=0,ripples=[],shake=0,intro=0,touched=false;
function setupQuestion(i,first){
  qi=i;const q=D.QS[i];const qt=$('#qtext');
  const fill=()=>{$('#qn').textContent=String(i+1).padStart(2,'0');$('#qcat').textContent=q.cat;$('#qko').textContent=q.ko;$('#qen').textContent=q.en;
    qt.classList.remove('out');qt.classList.add('pre');void qt.offsetWidth;qt.classList.remove('pre');};
  if(first)fill();else{qt.classList.add('out');setTimeout(fill,380);}
  $('#nextTxt').textContent=i===5?'Analyze':'Next';
  p=answers[i]!=null?answers[i]:3; p+= first?-5:4; v=0; target=answers[i]!=null?answers[i]:3; settled=false; intro=1;
  lastTickK=Math.floor(p*3);lastIntK=Math.round(p);
  updateProg();
}
function buildProg(){const pr=$('#prog');pr.querySelectorAll('.d,.a').forEach(n=>n.remove());
  for(let i=0;i<6;i++){const x=i/5*518;const d=document.createElement('div');d.className='d';d.style.left=x+'px';pr.appendChild(d);
    const a=document.createElement('div');a.className='a';a.style.left=x+'px';pr.appendChild(a);}}
function updateProg(){const ds=[...document.querySelectorAll('#prog .d')],as=[...document.querySelectorAll('#prog .a')];
  ds.forEach((d,i)=>{d.classList.toggle('done',i<qi);d.classList.toggle('cur',i===qi)});
  as.forEach((a,i)=>{if(answers[i]!=null&&i<qi){a.textContent=D.QS[i].opts[answers[i]];a.classList.add('show')}else a.classList.remove('show')});
  $('#prog .fill').style.width=(qi/5*518)+'px';}
const dialEl=$('#dialCanvas');
function dialDown(e){if(cur!=='quiz')return;const pt=toStage(e);if(pt.y<560)return;audio();poke();
  drag={vel:0,x:pt.x,y:pt.y,p0:p,t:performance.now(),hist:[{x:pt.x,t:performance.now()}],moved:false};target=null;settled=false;v=0;touched=true;$('#dialHint').style.opacity=0;
  try{dialEl.setPointerCapture(e.pointerId)}catch(_){} }
function dialMove(e){if(!drag)return;const pt=toStage(e);const dx=pt.x-drag.x;if(Math.abs(dx)>6)drag.moved=true;
  let np=drag.p0-dx/ARC; // rubber band
  if(np<0)np=-(1-1/(1+(-np)*.6))/.6*.6; if(np>6)np=6+(1-1/(1+(np-6)*.6));
  p=np;const now=performance.now();const hl=drag.hist[drag.hist.length-1];if(hl&&now>hl.t)drag.vel=drag.vel*.6+Math.abs(pt.x-hl.x)/(now-hl.t)*1000/ARC*.4;drag.hist.push({x:pt.x,t:now});while(drag.hist.length>6)drag.hist.shift();}
function dialUp(e){if(!drag)return;const pt=toStage(e);
  if(!drag.moved){ // tap to select
    const dx=pt.x-CX,dy=pt.y-CY;const ang=Math.atan2(dx,-dy);target=clamp(Math.round(p+ang/SP),0,6);v=0;
  }else{const h=drag.hist,a=h[0],b=h[h.length-1];const dt=Math.max(16,b.t-a.t);v=-(b.x-a.x)/dt*1000/ARC;v=clamp(v,-30,30);target=null;}
  drag=null;}
dialEl.addEventListener('pointerdown',dialDown);dialEl.addEventListener('pointermove',dialMove);
dialEl.addEventListener('pointerup',dialUp);dialEl.addEventListener('pointercancel',dialUp);

let lastT=performance.now();
function physics(dt){
  if(drag)return;
  if(target==null){
    v*=Math.exp(-3.2*dt);
    // detent magnet
    const n=Math.round(p);v+=(n-p)*28*dt*(Math.abs(v)<4?1:.2);
    if(p<0)v+=(-p)*160*dt; if(p>6)v-=(p-6)*160*dt;
    p+=v*dt;
    if(Math.abs(v)<1.6){target=clamp(Math.round(p),0,6);}
  }else{
    const k=210,c=2*Math.sqrt(k)*.62;const a=k*(target-p)-c*v;v+=a*dt;p+=v*dt;
    if(Math.abs(target-p)<.002&&Math.abs(v)<.02){p=target;v=0;if(!settled){settled=true;onSettle();}}
  }
}
function onSettle(){if(intro){intro=0;return;}note(Math.round(p),.12);tone(NOTE[clamp(Math.round(p),0,6)]*1.5,.06,.4,.04);buzz(12);flash=1;ripples.push({t:0});}
function haptics(now){
  const tk=Math.floor(p*3+.0001);const ik=Math.round(p);const sp=Math.abs(v);
  // 천천히 돌릴 때만 잔눈금 '톡' (빠르면 바람결 레이어가 대신함)
  if(lastTickK!==null&&tk!==lastTickK&&ik===lastIntK&&sp<4&&!intro&&now-lastSnd>60){tick(.05);lastSnd=now;}
  if(lastIntK!==null&&ik!==lastIntK&&ik>=0&&ik<=6){if(!intro){note(ik,clamp(.13+sp*.004,.13,.18));lastSnd=now;buzz(6);}flash=Math.max(flash,.7);shake=1;}
  lastTickK=tk;lastIntK=ik;
  spinUpdate(drag?Math.abs(drag.vel||0):sp);
}
function drawDial(now,dt){
  physics(dt);haptics(now);
  const q=D.QS[qi];const speed=Math.abs(v);
  // trail clear
  dc.globalCompositeOperation='source-over';
  dc.fillStyle=`rgba(0,0,0,${drag||speed>2?clamp(1-speed*.03,.45,1):1})`;dc.fillRect(0,0,W,H);
  const sx=shake>0?(Math.random()-.5)*2.2*shake:0;shake=Math.max(0,shake-dt*14);
  dc.save();dc.translate(sx,0);
  // glow under needle
  const gl=dc.createRadialGradient(CX,TOP+20,0,CX,TOP+20,420);
  gl.addColorStop(0,`rgba(56,96,255,${.32+flash*.35})`);gl.addColorStop(.45,'rgba(36,71,245,.08)');gl.addColorStop(1,'rgba(36,71,245,0)');
  dc.fillStyle=gl;dc.fillRect(0,TOP-420,W,H);
  // ring
  dc.strokeStyle='rgba(255,255,255,.14)';dc.lineWidth=1;dc.beginPath();dc.arc(CX,CY,R,Math.PI*1.2,Math.PI*1.8);dc.stroke();
  dc.strokeStyle='rgba(255,255,255,.06)';dc.beginPath();dc.arc(CX,CY,R-150,Math.PI*1.2,Math.PI*1.8);dc.stroke();
  // ticks every 2deg
  const blur=clamp(speed/18,0,1);
  for(let s=-30*6;s<=36*6+30;s++){
    const idxf=s/6;const ang=(idxf-p)*SP; if(Math.abs(ang)>.9)continue;
    const inRange=idxf>=0&&idxf<=6;const major=s%6===0&&inRange;
    const deg=ang*180/Math.PI;const lens=Math.exp(-(deg*deg)/(2*9*9));
    let L=major?36:(s%3===0?18:11);L*=1+.55*lens;
    let a=(inRange?.16:.07)+.8*lens*(inRange?1:.3); if(major)a=Math.max(a,.55);
    dc.strokeStyle=`rgba(255,255,255,${a})`;dc.lineWidth=major?2:1.2;
    const sn=Math.sin(ang),cs=Math.cos(ang);
    dc.beginPath();dc.moveTo(CX+sn*R,CY-cs*R);dc.lineTo(CX+sn*(R-L),CY-cs*(R-L));dc.stroke();
    if(blur>.1&&major){dc.strokeStyle=`rgba(255,255,255,${a*.25*blur})`;dc.lineWidth=6;dc.stroke();}
  }
  // labels
  for(let i=0;i<7;i++){
    const ang=(i-p)*SP;if(Math.abs(ang)>.85)continue;const deg=ang*180/Math.PI;const lens=Math.exp(-(deg*deg)/(2*7*7));
    const sn=Math.sin(ang),cs=Math.cos(ang);
    // english scale outside
    dc.save();dc.translate(CX+sn*(R+50),CY-cs*(R+50));dc.rotate(ang);dc.textAlign='center';dc.textBaseline='alphabetic';
    dc.font=`500 ${15+3*lens}px "Zalando Sans"`;dc.fillStyle=`rgba(255,255,255,${.25+.55*lens})`;dc.fillText(q.scale[i].toUpperCase(),0,0);
    dc.font=`400 13px "Geist Mono"`;dc.fillStyle=`rgba(126,160,255,${.25+.6*lens})`;dc.fillText(String(i+1).padStart(2,'0'),0,-24);dc.restore();
    // korean answer inside
    dc.save();dc.translate(CX+sn*(R-78),CY-cs*(R-78));dc.rotate(ang);dc.textAlign='center';dc.textBaseline='middle';
    const fs=22+16*lens;dc.font=`${lens>.6?700:500} ${fs}px "Pretendard Variable",Pretendard`;
    if(lens>.5){dc.shadowColor='rgba(92,133,255,.8)';dc.shadowBlur=24*lens*(.6+flash*.6);}
    dc.fillStyle=`rgba(255,255,255,${.28+.72*lens})`;dc.fillText(q.opts[i],0,0);dc.restore();
  }
  // needle
  const ny=TOP;dc.save();dc.shadowColor='rgba(92,133,255,1)';dc.shadowBlur=18+flash*24;
  dc.strokeStyle=`rgba(${120+flash*135|0},${150+flash*105|0},255,1)`;dc.lineWidth=3;dc.beginPath();dc.moveTo(CX,ny-16);dc.lineTo(CX,ny+50);dc.stroke();
  dc.fillStyle='#fff';dc.beginPath();dc.arc(CX,ny-16,4.5,0,Math.PI*2);dc.fill();dc.restore();
  // ripples
  ripples=ripples.filter(r=>(r.t+=dt)<.7);
  ripples.forEach(r=>{const k=r.t/.7;[64,96].forEach((rr,j)=>{dc.strokeStyle=`rgba(126,160,255,${(1-k)*(.7-j*.25)})`;dc.lineWidth=1.5;dc.beginPath();dc.arc(CX,ny,rr*ease(Math.min(1,k*1.2))+6,0,Math.PI*2);dc.stroke();});});
  dc.restore();
  flash=Math.max(0,flash-dt*5);
  // next button state
  const nb=$('#nextBtn');const ok=settled&&!drag&&p>=0&&p<=6;
  if(ok&&nb.classList.contains('hide')){nb.classList.remove('hide');}else if(!ok&&!nb.classList.contains('hide'))nb.classList.add('hide');
}
$('#nextBtn').addEventListener('click',()=>{if(cur!=='quiz')return;audio();poke();const sel=Math.round(p);answers[qi]=sel;chimeNext();buzz(10);
  ripples.push({t:0});
  if(qi<5){setupQuestion(qi+1,false);}else{toLoading();}});

/* ================= LOADING ================= */
const lc=mkCanvas($('#loadCanvas'));
const CELL=13,COLS=Math.ceil(W/CELL),ROWS=Math.ceil(H/CELL);
const GL=['0','1','·','.','+','0','1'];
const SPR={};
function sprites(){const cols={w:'#ffffff',b:'#7EA0FF',d:'#2447F5'};for(const c in cols){SPR[c]=GL.map(ch=>{const cv=document.createElement('canvas');cv.width=cv.height=CELL*2;const x=cv.getContext('2d');
  x.scale(2,2);x.fillStyle=cols[c];x.font='500 11px "Geist Mono",monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,CELL/2,CELL/2+.5);return cv;});}}
const hsh=(a,b)=>{let h=(a*374761393+b*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967295;};
let lT0=0,lDone=false,result=null;
function shapeD(ph,dx,dy){ // returns normalized distance (<1 inside)
  const ax=Math.abs(dx),ay=Math.abs(dy);
  const el=Math.sqrt((dx/300)**2+(dy/140)**2);
  const di=(ax/260+ay/260);const spike=Math.min(ax<10?ay/430:9,ay<10?ax/430:9);
  const hx=Math.max(ax*0.866+ay*.5,ay)/260;
  const t=ph; // 0..2
  let d;if(t<1){const k=ease(clamp((t-.75)/.25,0,1));d=lerp(el,Math.min(di,spike),k);}else{const k=ease(clamp((t-1.75)/.25,0,1));d=lerp(Math.min(di,spike),hx,k);}
  return d;}
/* ---- loading: analytic sound engine ---- */
let LA=null;
function loadAudioStart(dur){if(!AC)return;const t=AC.currentTime;const out=AC.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.05,t+.6);out.connect(master);
  const f=AC.createBiquadFilter();f.type='lowpass';f.Q.value=7;f.frequency.setValueAtTime(180,t);f.frequency.exponentialRampToValueAtTime(2400,t+dur);f.connect(out);
  const os=[55,55.4,110.3].map((fr,i)=>{const o=AC.createOscillator();o.type=i<2?'sawtooth':'triangle';o.frequency.value=fr;o.connect(f);o.start(t);return o;});
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=5.5;lg.gain.value=140;lfo.connect(lg);lg.connect(f.frequency);lfo.start(t);
  LA={out,os:[...os,lfo]};}
function loadAudioStop(){if(!LA||!AC)return;const t=AC.currentTime;LA.out.gain.cancelScheduledValues(t);LA.out.gain.setValueAtTime(LA.out.gain.value,t);LA.out.gain.linearRampToValueAtTime(0,t+.5);
  LA.os.forEach(o=>o.stop(t+.6));LA=null;}
function blip(f,vol=.03,dur=.03,type='square'){if(!AC)return;const t=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.01);}
function chirp(a=500,b=2600,dur=.2,vol=.07){if(!AC)return;const t=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';
  o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.08);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.1);click(.12,5000,.01);}
function ping(x){if(!AC)return;const f=900+ (x/W)*900;tone(f,0,.7,.08);tone(f*1.5,.03,.5,.04);click(.15,6500,.006);}
const HI=[1760,1975.5,2349.3,2637,2960,3520,3951];

/* ---- loading: visuals + interaction ---- */
const LD=6.6,STG=2.2;
let lRip=[],lLens={x:0,y:0,on:false,a:0},lStage=-1,lNextBlip=0,lAxShown=0,lCand=null;
const lEl=$('#loading');
lEl.addEventListener('pointerdown',e=>{if(cur!=='loading')return;audio();const pt=toStage(e);lRip.push({x:pt.x,y:pt.y,t:0});lLens.on=true;lLens.x=pt.x;lLens.y=pt.y;ping(pt.x);buzz(8);});
lEl.addEventListener('pointermove',e=>{if(cur!=='loading'||!lLens.on)return;const pt=toStage(e);const d=Math.hypot(pt.x-lLens.x,pt.y-lLens.y);lLens.x=pt.x;lLens.y=pt.y;
  if(d>18&&performance.now()-lNextBlip>30){blip(HI[Math.random()*7|0]*.5,.02,.02,'triangle');}});
['pointerup','pointercancel','pointerleave'].forEach(ev=>lEl.addEventListener(ev,()=>lLens.on=false));
const AXS=['PRICE','BRAND','CAREFUL','REVIEW','STYLE','IMPULSE'];
function drawLoad(now){
  const t=(now-lT0)/1000;const prog=clamp(t/LD,0,1);const ph=clamp(t/STG,0,2.999);const dtl=Math.min(.05,(now-(drawLoad.last||now))/1000);drawLoad.last=now;
  lc.fillStyle='#000';lc.fillRect(0,0,W,H);
  const cx=W/2,cy=H/2-10;const stageN=Math.min(2,Math.floor(t/STG));
  lRip=lRip.filter(r=>(r.t+=dtl)<1.6);lLens.a+=((lLens.on?1:0)-lLens.a)*Math.min(1,dtl*8);
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
    const x=i*CELL,y=j*CELL,px=x+CELL/2,py=y+CELL/2,dx=px-cx,dy=py-cy;
    const d=shapeD(ph,dx,dy);
    const rr=Math.pow(Math.pow(Math.abs(dx)/1.15,2.8)+Math.pow(Math.abs(dy),2.8),1/2.8);
    const hv=hsh(Math.abs(Math.round(dx/CELL)),Math.abs(Math.round(dy/CELL)));
    let a=0,col='w',g=0;
    if(d<1){const edge=1-d;a=.35+.65*Math.min(1,edge*3);
      const pulse=.5+.5*Math.sin(t*6-rr/22);a*=.55+.45*pulse;col=d>.82?'w':(hv>.55?'b':'w');
      g=(hv*7+Math.floor(t*10+rr/30))%GL.length|0; if(hv<.18)a*=.35;}
    else{const wave=Math.cos(rr/26-t*4.2);if(wave>.55){a=(wave-.55)*1.9*Math.exp(-rr/620)*(hv>.35?1:.35);col=hv>.8?'b':'d';g=(hv*5|0)+2;}}
    // touch ripples
    for(const r of lRip){const dd=Math.hypot(px-r.x,py-r.y),R0=r.t*520,w=Math.abs(dd-R0);if(w<26){const k=(1-w/26)*(1-r.t/1.6);a=Math.max(a,k);col=k>.5?'w':'b';g=(hv*7+r.t*20)|0;}}
    // lens
    if(lLens.a>.02){const dd=Math.hypot(px-lLens.x,py-lLens.y);if(dd<150){const k=(1-dd/150)*lLens.a;a=Math.max(a,a+k*.8);col=k>.45?'w':'b';g=(hv*13+t*30)|0;}}
    if(a<.04)continue;
    lc.globalAlpha=Math.min(1,a);lc.drawImage(SPR[col][g%GL.length],x,y,CELL,CELL);
  }
  lc.globalAlpha=1;
  // scan line
  const sy=(t*420)%(H+200)-100;const gr=lc.createLinearGradient(0,sy-60,0,sy);gr.addColorStop(0,'rgba(36,71,245,0)');gr.addColorStop(1,'rgba(92,133,255,.22)');
  lc.fillStyle=gr;lc.fillRect(0,sy-60,W,60);
  // ---- side readouts (small, English) ----
  const uv=result?result.uv:[50,50,50,50,50,50];
  lc.font='500 13px "Geist Mono",monospace';lc.textBaseline='middle';
  const LX=88,LY=380;
  if(stageN===0){ // streaming answer packets
    for(let k=0;k<6;k++){const vis=clamp((t-k*.3)/.25,0,1);if(!vis)continue;lc.globalAlpha=vis*.85;
      lc.fillStyle='rgba(255,255,255,.55)';lc.fillText(`Q${String(k+1).padStart(2,'0')}`,LX,LY+k*30);
      lc.fillStyle='#7EA0FF';lc.fillText(`${(answers[k]??3)+1} / 07`,LX+52,LY+k*30);
      lc.fillStyle='rgba(255,255,255,.35)';const hx=(hsh(k,Math.floor(t*14))*0xffffff|0).toString(16).padStart(6,'0');lc.fillText(hx,LX+130,LY+k*30);}
  }else if(stageN===1){ // axes mapping
    for(let k=0;k<6;k++){const vis=clamp((t-STG-k*.28)/.3,0,1);if(!vis)continue;lc.globalAlpha=vis;
      lc.fillStyle='rgba(255,255,255,.6)';lc.fillText(AXS[k],LX,LY+k*30);
      const val=uv[k]*ease(vis)/100;lc.fillStyle='#7EA0FF';lc.fillText(val.toFixed(2),LX+92,LY+k*30);
      lc.fillStyle='rgba(255,255,255,.15)';lc.fillRect(LX+142,LY+k*30,120,1);lc.fillStyle='#fff';lc.fillRect(LX+142,LY+k*30-.5,120*val,2);}
  }else{ // candidate matching
    if(!lCand&&result){lCand=D.TYPES.map((T,i)=>{let s=0;T.v.forEach((x,k)=>s+=(x-uv[k])**2);return{i,d:Math.sqrt(s)};}).sort((a,b)=>a.d-b.d);}
    (lCand||[]).forEach((c,k)=>{const vis=clamp((t-STG*2-k*.16)/.25,0,1);if(!vis)return;const best=k===0&&t>STG*2+1.4;lc.globalAlpha=vis*(best?1:(t>STG*2+1.4?.35:.75));
      lc.fillStyle=best?'#fff':'rgba(255,255,255,.6)';lc.fillText(D.TYPES[c.i].name.replace('The ','').toUpperCase(),LX,LY+k*26);
      lc.fillStyle=best?'#7EA0FF':'rgba(126,160,255,.7)';lc.fillText('d '+c.d.toFixed(1),LX+190,LY+k*26);
      if(best){lc.strokeStyle='#7EA0FF';lc.lineWidth=1;lc.strokeRect(LX-10,LY-12,260,24);}});
  }
  lc.globalAlpha=1;
  // right column: live sample counter
  lc.textAlign='right';lc.fillStyle='rgba(255,255,255,.4)';lc.fillText('SAMPLES',W-88,LY);lc.fillStyle='#fff';lc.fillText(String(Math.floor(prog*48213)).padStart(5,'0'),W-88,LY+22);
  lc.fillStyle='rgba(255,255,255,.4)';lc.fillText('CONFIDENCE',W-88,LY+62);lc.fillStyle='#7EA0FF';lc.fillText((prog*(result?result.match:90)).toFixed(1)+'%',W-88,LY+84);
  lc.textAlign='left';
  // labels
  const labels=['Reading behavior data','Mapping 6 axes','Matching shopper type'];
  $('#lLabel').textContent=prog>=1?'Matched':labels[stageN];$('#lStage').textContent=`0${stageN+1} / 03`;
  $('#lPct').textContent=String(Math.round(prog*100)).padStart(3,'0')+'%';$('#lBar').style.width=(prog*100)+'%';
  // ---- sound design ----
  if(stageN!==lStage){if(lStage>=0)chirp(400+stageN*300,1800+stageN*700);lStage=stageN;}
  if(prog<1&&now>lNextBlip){const dens=[.09,.06,.045][stageN];lNextBlip=now+dens*1000*(.5+Math.random());
    blip(HI[Math.random()*7|0]*(Math.random()<.3?2:1),.018+Math.random()*.012,.015+Math.random()*.02,Math.random()<.5?'square':'sine');}
  if(stageN===1){const k=Math.floor((t-STG)/.28);if(k>=0&&k<6&&k>=lAxShown){lAxShown=k+1;const f=440*Math.pow(2,(uv[k]-50)/40);blip(f,.05,.05,'sine');setTimeout(()=>blip(f*1.5,.04,.05,'sine'),70);}}
  if(stageN===2&&t>STG*2+1.4&&!drawLoad.lock){drawLoad.lock=1;thump(.6);tone(1318.5,.04,.6,.05);}
  if(prog>=1&&!lDone){lDone=true;loadAudioStop();buzz(20);setTimeout(()=>toResult(),700);}
}
function toLoading(){show('loading');lT0=performance.now();lDone=false;result=score();lStage=-1;lAxShown=0;lCand=null;lRip=[];drawLoad.lock=0;drawLoad.last=0;audio();loadAudioStart(LD);}

/* ================= SCORING ================= */
function score(){const uv=answers.map(a=>10+15*a);let best=0,bd=1e9;
  D.TYPES.forEach((T,i)=>{let s=0;T.v.forEach((x,k)=>s+=(x-uv[k])**2);const d=Math.sqrt(s);if(d<bd){bd=d;best=i;}});
  const match=clamp(98.6-bd*.32,71,98.6);return{type:best,uv,match:Math.round(match*10)/10};}
const jb=(w,a,b)=>{const c=w.charCodeAt(w.length-1);if(c<0xAC00||c>0xD7A3)return w+b;return w+((c-0xAC00)%28?a:b);};

/* ================= RESULT ================= */
function radarSVG(uv,tv){const c=260,r=190,n=6;const pt=(i,val)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[c+Math.cos(a)*r*val/100,c+Math.sin(a)*r*val/100];};
  let s=`<svg viewBox="0 0 520 520"><defs><radialGradient id="rg"><stop offset="0" stop-color="#5C85FF" stop-opacity=".35"/><stop offset="1" stop-color="#2447F5" stop-opacity=".06"/></radialGradient>
  <filter id="gw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
  [20,40,60,80,100].forEach(l=>{s+=`<polygon points="${[...Array(n)].map((_,i)=>pt(i,l).join(',')).join(' ')}" fill="none" stroke="#DCE1EE" stroke-width="${l===100?1.4:1}"/>`;});
  for(let i=0;i<n;i++){const [x,y]=pt(i,100);s+=`<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="#E6E9F2"/>`;}
  s+=`<polygon points="${tv.map((v,i)=>pt(i,v).join(',')).join(' ')}" fill="none" stroke="#A9B6E8" stroke-width="2" stroke-dasharray="5 5"/>`;
  s+=`<g class="ru" style="transform-origin:260px 260px;transform:scale(0);transition:transform 1.4s cubic-bezier(.2,1.2,.3,1)"><polygon points="${uv.map((v,i)=>pt(i,v).join(',')).join(' ')}" fill="url(#rg)" stroke="#2447F5" stroke-width="2.5" stroke-linejoin="round"/>`;
  uv.forEach((v,i)=>{const [x,y]=pt(i,v);s+=`<circle cx="${x}" cy="${y}" r="9" fill="#5C85FF" opacity=".35" filter="url(#gw)"/><circle cx="${x}" cy="${y}" r="5" fill="#2447F5" stroke="#fff" stroke-width="2"/>`;});
  s+='</g>';
  D.KAX.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;const x=c+Math.cos(a)*(r+44),y=c+Math.sin(a)*(r+40);
    s+=`<text x="${x}" y="${y}" text-anchor="middle" font-family="Pretendard Variable,Pretendard" font-size="17" font-weight="600" fill="#0D0D10">${k}</text>
    <text x="${x}" y="${y+21}" text-anchor="middle" font-family="Zalando Sans" font-size="15" fill="#2447F5">${uv[i]}</text>`;});
  return s+'</svg>';}
function buildResult(R){const T=D.TYPES[R.type],uv=R.uv,n=R.type;
  const order=uv.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);const top1=D.KAX[order[0][1]],top2=D.KAX[order[1][1]],low=D.KAX[order[5][1]];
  const sum=`<em>${jb(top1,'과','와')}</em> <em>${jb(top2,'이','가')}</em> 가장 높고,<br><em>${jb(low,'은','는')}</em> 낮은 편입니다.`;
  const lines=T.body.split('\n');const big=`<b>${lines[0]}${lines[1]&&!/[.]$/.test(lines[0])?'\n'+lines[1]:''}</b>`;
  const firstEnd=lines.findIndex(l=>/[.]$/.test(l));const bigTxt=`<b>${lines.slice(0,firstEnd+1).join('\n')}</b>\n${lines.slice(firstEnd+1).join('\n')}`;
  const mts=T.mt.map(i=>D.TYPES[i]);
  return `<div class="wrap">
  <div class="hero">
    <div class="top"><div class="logo">WIDIT</div><div class="match">Match<b><span id="mPct">0.0</span>%</b></div></div>
    <div class="orbit o2"></div><div class="orbit o1"></div>
    <div class="hobj"><img src="assets/type-${n+1}.png?v=3" alt=""></div>
    <div class="htxt"><div class="tn">Type ${String(n+1).padStart(2,'0')} / 07</div><h1>${T.name}</h1><div class="one">${T.one}</div><div class="tag">${T.tag}</div></div>
    <div class="scrollhint">Scroll<i></i></div>
  </div>
  <div class="sec blk rv"><div class="lab">Behavior Profile</div><div class="h2">나의 쇼핑 행동 프로필</div>
    <div class="profile"><div class="radarbox">${radarSVG(uv,T.v)}</div>
    <div><div class="summary">${sum}</div><div class="legend"><span><i></i>나의 응답</span><span><i class="t"></i>${T.name.replace('The ','')} 평균</span></div></div></div>
    <div class="statwrap"><div class="blob" style="left:-40px;top:40px;width:360px;height:260px;background:#BFD0FF"></div><div class="blob" style="right:40px;top:-30px;width:320px;height:300px;background:#E3D9FF"></div>
    <div class="blob" style="left:45%;bottom:-40px;width:300px;height:200px;background:#C9F0FF;opacity:.6"></div>
    <div class="glass stats">${D.KAX.map((k,i)=>`<div class="stat ${i===order[0][1]||i===order[1][1]?'hi':''}"><div class="k">${k}</div><div class="e">${D.AX[i]}</div><div class="n" data-v="${uv[i]}">0<small>/100</small></div><div class="bar2"><i data-w="${uv[i]}"></i></div></div>`).join('')}</div></div>
  </div>
  <div class="sec blk rv"><div class="lab">Character</div><div class="h2">이런 쇼핑을 합니다</div>
    <div class="big">${bigTxt}</div><div class="kws">${T.kw.map(k=>`<span>#${k}</span>`).join('')}</div></div>
  <div class="sec blk rv"><div class="lab">In the Store</div><div class="h2">매장에서는 이렇게 움직입니다</div>
    <div class="journey"><div class="ln"></div>${T.scn.map((s,i)=>`<div class="jstep"><div class="t">${['Enter','Browse','Decide'][i]}</div><p>${s}</p></div>`).join('')}</div></div>
  <div class="sec blk rv"><div class="lab">Strengths &amp; Watch-outs</div><div class="h2">잘하는 점, 놓치기 쉬운 점</div>
    <div class="two"><div><h3><span class="sym">+</span>강점</h3><ul>${T.str.map(s=>`<li>${s}</li>`).join('')}</ul></div>
    <div><h3><span class="sym">–</span>주의할 점</h3><ul>${T.cau.map(s=>`<li>${s}</li>`).join('')}</ul></div></div></div>
  <div class="sec blk rv"><div class="lab">Chemistry</div><div class="h2">함께 장보면 좋은 유형</div>
    <div class="chem"><div class="blob" style="left:20%;top:10px;width:420px;height:200px;background:#C7D5FF"></div><div class="blob" style="right:5%;bottom:0;width:300px;height:200px;background:#E6DCFF"></div>
    ${mts.map((m,i)=>`<div class="glass"><img src="assets/type-${T.mt[i]+1}.png?v=3" alt=""><div><div class="r">${i?'Good Balance':'Best Match'}</div><div class="nm">${m.name}</div><div class="o">${m.one}</div></div></div>`).join('')}</div></div>
  <div class="sec blk rv"><div class="lab">Widit for You</div><div class="h2">Widit은 이렇게 도와드립니다</div>
    <div class="widit"><img src="${ROBOT}" alt="">
    ${T.wf.map((w,i)=>`<div class="glass wf ${i?'b':'a'}"><div class="r">0${i+1}</div><h4>${w[0]}</h4><p>${w[1]}</p></div>`).join('')}</div></div>
  <div class="sec blk rv"><div class="pcard"><div class="pc"><div class="pl"><span>WIDIT</span><span>${String(n+1).padStart(2,'0')} / 07</span></div><img src="assets/type-${n+1}.png?v=3" alt=""><div class="pn">${T.name}</div><div class="po">${T.one}</div></div>
    <div class="pt"><div class="lab">Photo Card</div><div class="h2">내 유형의 포토카드를<br>찾아보세요</div><p>전시장 곳곳에 일곱 가지 유형의 카드가 있습니다.<br>${T.name}의 카드를 찾아 가져가세요.</p></div></div></div>
  <div class="endpad"></div></div>`;}
let cdT=0,cdLast=0,io=null;
function toResult(){chimeDone();const sc2=$('#rScroll');sc2.innerHTML=buildResult(result);sc2.scrollTop=0;show('result');resetCD();
  // count up match
  const m=result.match,t0=performance.now();(function f(n){const k=clamp((n-t0)/1600,0,1);const e=$('#mPct');if(e)e.textContent=(m*ease(k)).toFixed(1);if(k<1)requestAnimationFrame(f);})(t0);
  if(io)io.disconnect();
  io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const el=en.target;el.classList.add('in');io.unobserve(el);
    const ru=el.querySelector('.ru');if(ru)setTimeout(()=>ru.style.transform='scale(1)',150);
    el.querySelectorAll('.bar2 i').forEach(b=>b.style.width=b.dataset.w+'%');
    el.querySelectorAll('.n[data-v]').forEach(nn=>{const tv=+nn.dataset.v,t1=performance.now();(function g(x){const k=clamp((x-t1)/1300,0,1);nn.firstChild.nodeValue=Math.round(tv*ease(k));if(k<1)requestAnimationFrame(g);})(t1);});
    }),{root:sc2,threshold:.18});
  sc2.querySelectorAll('.rv').forEach(e=>io.observe(e));
}
function resetCD(){cdT=30;}
$('#rScroll').addEventListener('scroll',()=>{if(cur==='result')resetCD();},{passive:true});
$('#homeBtn').addEventListener('click',()=>{goHome();});
$('#gbBtn').addEventListener('click',()=>{openGB();});

/* ================= GUESTBOOK ================= */
// Supabase(REST)에 저장 · 오프라인일 땐 기기에 보관했다가 연결되면 자동 전송
const CFG=window.WIDIT_CONFIG||{};
const SB=CFG.supabaseUrl&&CFG.supabaseKey?{u:CFG.supabaseUrl.replace(/\/$/,'')+'/rest/v1/'+(CFG.table||'guestbook'),k:CFG.supabaseKey}:null;
const GBK='widit-guestbook-v1',QK='widit-guestbook-queue';
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return[]}};
const lsSet=(k,a)=>{try{localStorage.setItem(k,JSON.stringify(a.slice(0,300)))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sbH=()=>({apikey:SB.k,Authorization:'Bearer '+SB.k,'Content-Type':'application/json'});
async function sbList(){const r=await fetch(SB.u+'?select=message,name,type,created_at&order=created_at.desc&limit=120',{headers:sbH(),cache:'no-store'});
  if(!r.ok)throw new Error(r.status);return (await r.json()).map(n=>({m:n.message,n:n.name,t:n.type,d:Date.parse(n.created_at)}));}
async function sbInsert(n){const r=await fetch(SB.u,{method:'POST',headers:{...sbH(),Prefer:'return=minimal'},
  body:JSON.stringify({message:n.m,name:n.n||null,type:n.t||null,device:CFG.deviceName||'ipad',created_at:new Date(n.d).toISOString()})});if(!r.ok)throw new Error(r.status);}
async function flushQueue(){if(!SB)return;const q=lsGet(QK);if(!q.length)return;const left=[];
  for(const n of q.reverse()){try{await sbInsert(n)}catch(e){left.unshift(n)}}lsSet(QK,left);}
let gbCache=null;
function renderGB(list,fresh){const L=$('#gbList');const pend=lsGet(QK);const all=[...(fresh?[fresh]:[]),...pend.filter(p=>!fresh||p.d!==fresh.d),...(list||[])];
  const seen=new Set(),a=all.filter(n=>{const k=n.d+'|'+n.m;if(seen.has(k))return false;seen.add(k);return true;});
  L.innerHTML=a.length?a.map((n,i)=>`<div class="note ${fresh&&i===0?'new':''}"><p>${esc(n.m)}</p><div class="m"><span>${esc(n.n||'Visitor')}</span><span>${esc(n.t)}</span></div></div>`).join('')
  :'<div class="note"><p>첫 번째 방명록을 남겨주세요.</p><div class="m"><span>Widit</span><span></span></div></div>';}
async function loadGB(){if(!SB){gbCache=lsGet(GBK);renderGB(gbCache);return;}
  renderGB(gbCache||lsGet(GBK));
  try{await flushQueue();gbCache=await sbList();lsSet(GBK,gbCache);if(gbOpen)renderGB(gbCache);}catch(e){}}
let gbOpen=false;
function openGB(){gbOpen=true;$('#gbType').textContent=result?D.TYPES[result.type].name:'Visitor';$('#gb').classList.add('on');gbIdle=90;loadGB();}
function closeGB(){gbOpen=false;$('#gb').classList.remove('on');document.activeElement&&document.activeElement.blur();resetCD();}
$('#gbClose').addEventListener('click',closeGB);$('#gb .dim').addEventListener('click',closeGB);
let sending=false;
$('#gbSend').addEventListener('click',async()=>{if(sending)return;const m=$('#gbMsg').value.trim();if(!m){toast('메시지를 입력해 주세요');return;}
  const n={m,n:$('#gbName').value.trim(),t:result?D.TYPES[result.type].name.replace('The ',''):'',d:Date.now()};
  sending=true;$('#gbMsg').value='';$('#gbName').value='';document.activeElement.blur();
  if(!SB){const a=lsGet(GBK);a.unshift(n);lsSet(GBK,a);gbCache=a;renderGB(a,null);toast('방명록이 남겨졌습니다. 고맙습니다!');sending=false;return;}
  renderGB(gbCache,n);
  try{await sbInsert(n);gbCache=[n,...(gbCache||[])];lsSet(GBK,gbCache);toast('방명록이 남겨졌습니다. 고맙습니다!');}
  catch(e){const q=lsGet(QK);q.unshift(n);lsSet(QK,q);toast('저장했어요. 연결되면 자동으로 올라갑니다');}
  sending=false;});
addEventListener('online',flushQueue);setInterval(flushQueue,60000);setTimeout(flushQueue,3000);
let gbIdle=90;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200);}

/* ================= FLOW / IDLE ================= */
let idle=0;function poke(){idle=0;gbIdle=90;if(cur==='result')resetCD();}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,poke,true));
function goHome(){closeGB();$('#gb').classList.remove('on');gbOpen=false;answers=[];show('start');sT0=performance.now();}
function startQuiz(e){if(cur!=='start')return;audio();chimeStart();buzz(15);
  const pt=toStage(e);const r=document.createElement('div');r.className='ripple';r.style.left=pt.x+'px';r.style.top=pt.y+'px';$('#start').appendChild(r);setTimeout(()=>r.remove(),900);
  const w=$('#wipe');w.classList.remove('go');void w.offsetWidth;w.classList.add('go');cur='wiping';
  setTimeout(()=>{answers=[];buildProg();$('#dialHint').style.opacity=1;touched=false;show('quiz');setupQuestion(0,true);
    dc.fillStyle='#000';dc.fillRect(0,0,W,H);
    setTimeout(()=>{w.classList.remove('go');w.style.height='0';},50);},760);}
$('#start').addEventListener('pointerdown',startQuiz);
$('#start').addEventListener('pointermove',e=>{const pt=toStage(e);touchX=(pt.x/W-.5)*2;touchY=(pt.y/H-.5)*2;});

/* ================= LOOP ================= */
function loop(now){const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
  if(cur==='start'||cur==='wiping')drawStart(now);
  if(cur!=='quiz'&&SPIN)spinUpdate(0);
  if(cur==='quiz'){drawDial(now,dt);idle+=dt;if(idle>60)goHome();}
  if(cur==='loading')drawLoad(now);
  if(cur==='result'){if(gbOpen){gbIdle-=dt;if(gbIdle<=0)goHome();}else{cdT-=dt;if(cdT<=0)goHome();}
    const n=Math.max(0,Math.ceil(cdT));const cd=$('#cdN');if(cd.textContent!=n)cd.textContent=n;$('#dockBar').style.width=(clamp(cdT/30,0,1)*100)+'%';}
  requestAnimationFrame(loop);}
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{sprites();});sprites();
requestAnimationFrame(loop);

// offline cache
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
// debug: ?demo=result
const qp=new URLSearchParams(location.search);
if(qp.get('demo')==='result'){answers=[3,4,3,4,3,2];result=score();toResult();}
if(qp.get('demo')==='quiz'){buildProg();show('quiz');setupQuestion(+(qp.get('q')||0),true);}
if(qp.get('demo')==='loading'){answers=[3,4,3,4,3,2];toLoading();lT0=performance.now()-(+(qp.get('t')||0)*1000);if(qp.get('hold'))lDone=true;}
})();
