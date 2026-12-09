(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=960,H=540,worldW=2860,ground=468;
const img=(src)=>{const i=new Image();i.src=src;return i};
const bg=img('assets/cenario.webp'),heroSheet=img('assets/heroi.png'),monsterSheet=img('assets/monstro.png');
const heroFrame={w:266,h:230,n:4},monsterFrame={w:186,h:118,n:2};
const $=id=>document.getElementById(id);
let state='intro',camera=0,coins=0,lives=3,last=0,keys={},touch={x:0,run:false,jump:false,attack:false};
let player,monsters,coinItems,spikes,particles,finishTimer=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function reset(){
 camera=0;coins=0;lives=3;finishTimer=0;player={x:55,y:ground-70,vx:0,vy:0,w:45,h:65,face:1,onGround:false,attack:0,invuln:0,anim:0};
 monsters=[{x:650,y:ground-37,alive:true,dir:1},{x:1190,y:ground-37,alive:true,dir:-1},{x:1810,y:ground-37,alive:true,dir:1},{x:2290,y:ground-37,alive:true,dir:-1}];
 coinItems=[];for(let i=0;i<30;i++)coinItems.push({x:260+i*82,y: i%3===0?ground-145:ground-95,got:false});
 spikes=[{x:470,w:52},{x:920,w:62},{x:1430,w:62},{x:2040,w:68}];particles=[];
 updateHud();
}
function updateHud(){$('coins').textContent=coins;$('lives').textContent=lives}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function drawBackground(){
 // Repeat the supplied cavern scene without its original portal; the portal is placed at the level exit.
 for(let x=0;x<worldW;x+=960){
   if(bg.complete&&bg.naturalWidth)ctx.drawImage(bg,0,0,320,400,x-camera,0,960,540);
   else {rect(x-camera,0,960,540,'#5b4141');}
 }
 // Ground and rocky ledges
 rect(0,ground-camera*0, W, H-ground,'#542b20');
 for(let x=0;x<W;x+=32){rect(x,ground+5,30,16,'#6c3824');rect(x+8,ground+24,22,12,'#49251e')}
 // distant stalactite silhouettes
}
function drawPortal(x){
 const sx=x-camera; if(sx<-80||sx>W+80)return;
 rect(sx+10,ground-68,46,68,'#9d4c12');rect(sx+17,ground-60,32,60,'#ffb52e');
 rect(sx+22,ground-54,22,54,'#f01635');rect(sx+14,ground-69,10,9,'#ffc73d');rect(sx+44,ground-69,10,9,'#ffc73d');
 rect(sx+4,ground-73,12,9,'#f7a923');rect(sx+50,ground-73,12,9,'#f7a923');
}
function drawHero(){
 const p=player,sx=p.x-camera;
 if(p.invuln>0&&Math.floor(performance.now()/90)%2===0)return;
 if(heroSheet.complete&&heroSheet.naturalWidth){
   const frame=Math.floor(p.anim/9)%heroFrame.n;
   ctx.save();if(p.face<0){ctx.translate(sx+p.w,0);ctx.scale(-1,1);ctx.drawImage(heroSheet,frame*heroFrame.w,0,heroFrame.w,heroFrame.h,0,p.y,p.w,p.h)}else ctx.drawImage(heroSheet,frame*heroFrame.w,0,heroFrame.w,heroFrame.h,sx,p.y,p.w,p.h);ctx.restore();
 } else {rect(sx,p.y,p.w,p.h,'#293ee9')}
 if(p.attack>0){ctx.fillStyle='#ffe36c';ctx.fillRect(p.face>0?sx+p.w:sx-30,p.y+24,30,7)}
}
function drawMonster(m){
 const sx=m.x-camera;if(sx<-80||sx>W+80)return;
 if(monsterSheet.complete&&monsterSheet.naturalWidth){let f=Math.floor(performance.now()/240)%2;ctx.drawImage(monsterSheet,f*monsterFrame.w,0,monsterFrame.w,monsterFrame.h,sx,m.y,58,38)}
 else rect(sx,m.y,50,35,'#a22c38');
}
function draw(){
 ctx.clearRect(0,0,W,H);drawBackground();
 // coins
 coinItems.forEach(c=>{if(c.got)return;let x=c.x-camera;if(x<-20||x>W+20)return;let bob=Math.sin(performance.now()/180+c.x)*3;rect(x-7,c.y-10+bob,14,20,'#ffb82e');rect(x-3,c.y-7+bob,6,14,'#fff08a');});
 spikes.forEach(s=>{let x=s.x-camera;if(x<-70||x>W+70)return;for(let i=0;i<s.w;i+=18){ctx.fillStyle='#d8b7a1';ctx.beginPath();ctx.moveTo(x+i,ground);ctx.lineTo(x+i+9,ground-27);ctx.lineTo(x+i+18,ground);ctx.fill()}});
 monsters.forEach(m=>{if(m.alive)drawMonster(m)});
 drawPortal(2690);drawHero();
 // progress line
 rect(18,18,200,8,'#291b20');rect(18,18,200*(player.x/(worldW-100)),8,'#ffc04b');
 ctx.fillStyle='#fff0d3';ctx.font='bold 12px system-ui';ctx.fillText('CAMINHO ATÉ O PORTAL',18,14);
 particles.forEach(pt=>{ctx.globalAlpha=pt.life;rect(pt.x-camera,pt.y,pt.size,pt.size,pt.color);ctx.globalAlpha=1});
}
function hitBox(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function hurt(){if(player.invuln>0)return;lives--;player.invuln=100;player.vx=-player.face*4;player.vy=-7;updateHud();if(lives<=0){state='over';$('gameover').classList.remove('hidden')}}
function update(dt){
 if(state!=='playing')return;
 const p=player, left=keys.ArrowLeft||keys.KeyA||touch.x<-.25,right=keys.ArrowRight||keys.KeyD||touch.x>.25;
 let moving=(right?1:0)-(left?1:0);let running=keys.ShiftLeft||keys.ShiftRight||touch.run;
 let speed=running?5.4:3.25;
 if(moving){p.vx=moving*speed;p.face=moving}else p.vx*=.78;
 p.x=clamp(p.x+p.vx,0,worldW-60);
 if((keys.Space||keys.ArrowUp||keys.KeyW||touch.jump)&&p.onGround){p.vy=-12.2;p.onGround=false;touch.jump=false}
 p.vy+=.58;p.y+=p.vy;if(p.y+p.h>=ground){p.y=ground-p.h;p.vy=0;p.onGround=true}
 p.anim+=Math.abs(p.vx)>0.4?1.4:.25;if(p.attack>0)p.attack--;if(p.invuln>0)p.invuln--;
 if((keys.KeyJ||keys.KeyK||touch.attack)&&p.attack<=0){p.attack=14;touch.attack=false;keys.KeyJ=false;keys.KeyK=false}
 if(p.attack>7){monsters.forEach(m=>{if(m.alive&&Math.abs((m.x+25)-(p.x+p.w/2))<75&&Math.abs(m.y-p.y)<65&&((m.x-p.x)*p.face>-20)){m.alive=false;for(let i=0;i<9;i++)particles.push({x:m.x+25+(Math.random()-.5)*30,y:m.y+15+(Math.random()-.5)*25,life:1,size:4,color:'#ff6751'})}})}
 coinItems.forEach(c=>{if(!c.got&&Math.abs(c.x-(p.x+p.w/2))<25&&Math.abs(c.y-(p.y+p.h/2))<38){c.got=true;coins++;updateHud();for(let i=0;i<5;i++)particles.push({x:c.x,y:c.y,life:1,size:3,color:'#ffd34e'})}});
 spikes.forEach(s=>{if(hitBox({x:p.x+7,y:p.y+p.h-22,w:p.w-14,h:22},{x:s.x,y:ground-24,w:s.w,h:24}))hurt()});
 monsters.forEach(m=>{if(!m.alive)return;m.x+=m.dir*.8;if(m.x<Math.max(80,(Math.floor(m.x/500))*500-150)||m.x>Math.min(worldW-100,Math.floor(m.x/500)*500+400))m.dir*=-1;if(hitBox({x:p.x+6,y:p.y+8,w:p.w-12,h:p.h-8},{x:m.x+5,y:m.y+5,w:48,h:30}))hurt()});
 particles.forEach(pt=>{pt.y-=1.1;pt.life-=.035});particles=particles.filter(pt=>pt.life>0);
 camera=clamp(p.x-W*.36,0,worldW-W);
 if(p.x>2640){state='victory';finishTimer=0;$('final-coins').textContent=coins}
}
function loop(t){let dt=Math.min(2,(t-last)/16.67||1);last=t;if(state==='playing')update(dt);draw();if(state==='victory'){finishTimer++;if(finishTimer>10){$('victory').classList.remove('hidden')}}requestAnimationFrame(loop)}
function begin(){reset();state='playing';$('overlay').classList.add('hidden');$('victory').classList.add('hidden');$('gameover').classList.add('hidden')}
$('start').onclick=begin;$('again').onclick=begin;$('retry').onclick=begin;
window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()});
window.addEventListener('keyup',e=>keys[e.code]=false);
function bindHold(id,prop){let el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();touch[prop]=true;el.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>{touch[prop]=false}))}
bindHold('jump','jump');bindHold('run','run');bindHold('attack','attack');
const stick=$('stick'),knob=$('knob');let activeStick=null;
stick.addEventListener('pointerdown',e=>{activeStick=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});
stick.addEventListener('pointermove',e=>{if(activeStick===e.pointerId)moveStick(e)});
function moveStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=35,n=len?Math.min(1,max/len):0;touch.x=(dx*n)/max;knob.style.transform=`translate(${dx*n}px,${dy*n}px)`}
function releaseStick(){activeStick=null;touch.x=0;knob.style.transform='translate(0,0)'}
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>stick.addEventListener(ev,releaseStick));
reset();requestAnimationFrame(loop);
})();