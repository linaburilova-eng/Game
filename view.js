"use strict";
const world=$('world'),ctx=world.getContext('2d',{alpha:false}),images={},touches=new Map();
let width,height,scale,tool=0,selected='',moved=false,origin,dirty=true,hits=[],loaded=false;
const assets=Promise.all(['night','district','metro','valley','folk','poses','places'].map(name=>new Promise((resolve,reject)=>{
 let image=images[name]=new Image();image.onload=resolve;image.onerror=reject;image.src=name+'.png'
})));
function resize(){
 width=world.clientWidth;height=world.clientHeight;
 scale=Math.min(2,devicePixelRatio||1,Math.sqrt(2350000/Math.max(1,width*height)));
 world.width=width*scale;world.height=height*scale;dirty=true
}
new ResizeObserver(resize).observe(world);resize();
function sprite(g,t,x,y,w,n=0){
 if(t>=43&&t<=45){
  sprite(g,[6,7,14][t-43],x,y,w*.82);
  g.save();g.textAlign='center';g.font=w*.23+'px system-ui';g.fillStyle='white';
  g.fillText(['⚡','💧','🔥'][t-43],x+w*.24,y-w*.09);g.restore();return
 }
 if(t===14){
  g.save();g.translate(x,y);g.scale(w/100,w/100);
  const shape=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))};
  shape('M-46 -25L0 -47L46 -25L46 -18L0 3L-46 -18Z','#483568');
  shape('M-46 -25L0 -47L46 -25L0 -4Z','#9062cb');
  for(let [u,v] of [[-16,-32],[14,-22]]){
   g.save();g.translate(u,v);
   let tank=g.createLinearGradient(-18,0,18,0);
   ['#35205a','#b28adb','#72509e','#302057'].forEach((c,i)=>tank.addColorStop(i/3,c));
   g.fillStyle=tank;g.fillRect(-18,-40,36,40);
   for(let h of [0,-5,-34,-40]){
    g.beginPath();g.ellipse(0,h,18,8,0,0,7);
    if(!h||h===-40){g.fillStyle=h?'#b8a0f4':tank;g.fill()}
    g.lineWidth=2;g.strokeStyle=h===-34?'#ffc18a':'#d6a5ff';g.stroke()
   }
   shape('M0 -10Q-13 -13 -6 -24L-4 -20L1 -30Q15 -13 0 -10','#ffb253');
   g.restore()
  }
  g.restore();return
 }
 if(t===41||t===42){
  sprite(g,t===41?39:19,x,y,w);
  g.save();g.fillStyle='#111833';g.beginPath();g.arc(x+w*.23,y-w*.24,w*.17,0,7);g.fill();
  g.textAlign='center';g.font=w*.21+'px system-ui';g.fillStyle='white';g.fillText(t===41?'🪵':'⛏️',x+w*.23,y-w*.17);g.restore();return
 }
 let image,i,cols,sy,sh;
 if(t>=32){i=t-32;image=images.valley;cols=3;sy=[0,410,799][i/3|0];sh=[405,384,394][i/3|0]}
 else if(t>=15&&t<=30){i=t-15;image=images.metro;cols=4}
 else if([13,3,4].includes(t)){i=t===13?n%3:t===3?3+n%2:5;image=images.night;cols=3;sy=i<3?0:520;sh=i<3?516:504}
 else if(t===1||t===31||t===5){
  g.font='bold '+w*.33+'px system-ui';g.fillStyle='#ffcb74';g.textAlign='center';g.fillText(({1:'🛣',31:'🛤',5:'×',14:'🔥'})[t],x,y-w*.15);return
 }else{image=images.district;i=({2:n%2,11:2,6:3,7:4,8:5,9:6,10:7,12:8})[t];cols=3;sy=[0,418,828][i/3|0];sh=[416,406,410][i/3|0]}
 let sw=image.width/cols;
 g.drawImage(image,i%cols*sw,sy??Math.floor(i/cols)*sw,sw-1,sh||sw-1,x-w/2,y-w,w,w)
}
function figure(g,i,x,y,h,pose=false){
 let r=i>>2,sy=(pose?[0,319,633,943]:[0,320,686,961])[r],sh=(pose?[315,308,304,311]:[315,359,268,283])[r],w=313*h/sh;
 g.drawImage(pose?images.poses:images.folk,i%4*313.5,sy,313,sh,x-w/2,y-h,w,h)
}
function poly(points,fill){
 ctx.beginPath();for(let [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle=fill;ctx.fill()
}
function diamond(x,y,r,color){poly([[x-r,y],[x,y-r/2],[x+r,y],[x,y+r/2]],color)}
function point(x,y){return [width/2+(64*(x-y)-s.cx)*s.z,height/2+(32*(x+y)-s.cy)*s.z]}
function traffic(objects,z){
 // Sample across all districts, independent of the camera position.
 let step=Math.max(1,Math.ceil(city.pop/220)),n=0;
 for(let home of city.homes)for(let id of s.families[home]){
  if(n++%step)continue;
  let trip=journey(id,home);
  if(trip.at!=='street')continue;
  let {x,y,dx,dy,drive}=trip,[u,v]=point(x,y);
  if(u< -40||v< -40||u>width+40||v>height+40)continue;
  let lane=(drive?4:12)*z;
  objects.push([x,y,null,0,u-(dx+dy)*lane,v+(dx-dy)*lane*.5,{id,dx,dy,drive}])
 }
}
function traveler({id,dx,dy,drive},u,v,z){
 let dir=dx-dy;
 ctx.save();ctx.translate(u,v);ctx.scale(z,z);
 if(!drive){
  ctx.scale(dir<0?-1:1,1);
  figure(ctx,(id-1)%8,0,2+Math.sin(s.time*13+id)*.9,21)
 }else{
  ctx.rotate(Math.atan2(dy+dx,2*dir));
  if(city.count(10)&&id%6===0)ctx.scale(1.6,1.15);
  ctx.fillStyle=['#ffc262','#f4779a','#56dedb','#b0afff'][id%4];
  ctx.fillRect(-10,-5,20,10);ctx.fillStyle='#192647';ctx.fillRect(-7,-4,12,8);
  ctx.fillStyle='#a5d9fa';ctx.fillRect(2,-3,3,6);
  ctx.fillStyle='#fff5ae';ctx.fillRect(8,-4,2,3);ctx.fillRect(8,1,2,3)
 }
 ctx.restore()
}
function draw(){
 if(!loaded)return;
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.fillStyle='#090d21';ctx.fillRect(0,0,width,height);
 let objects=[],rails=[];hits=[];bubbles=[];bubbleHits=[];
 const z=s.z;
 for(let y=0;y<36;y++)for(let x=0;x<48;x++){
  let [u,v]=point(x,y);
  if(u< -100*z||u>width+100*z||v< -38*z||v>height+160*z)continue;
  diamond(u,v,65*z,'#3b4166');diamond(u,v,63*z,(x*3+y)%4?'#222744':'#242c49')
 }
 river();
 for(let k in s.tiles){
  let [x,y]=xy(k),t=s.tiles[k],[u,v]=point(x,y);
  if(u< -100*z||u>width+100*z||v< -38*z||v>height+160*z)continue;
  if(water(x,y))diamond(u,v,66*z,'#d7ad79');
  if(t===1||t===31){
   diamond(u,v,63*z,'#555976');diamond(u,v,43*z,'#12162e');
   for(let [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
    if(s.tiles[[x+a,y+b]]!==t)continue;
    let dx=(a-b)*64*z,dy=(a+b)*32*z,l=dx*.32,m=-dy*.32;
    poly([[u-l,v-m],[u+l,v+m],[u+l+dx*.53,v+m+dy*.53],[u-l+dx*.53,v-m+dy*.53]],'#12162e');
    ctx.strokeStyle='#e3ba8e';ctx.lineWidth=1.5*z;
    for(let shift of t===1?[0]:[-4,4]){
     ctx.beginPath();ctx.moveTo(u+dx*(shift?0:.19),v+shift*z+dy*(shift?0:.19));ctx.lineTo(u+dx*(shift?.51:.34),v+shift*z+dy*(shift?.51:.34));ctx.stroke()
    }
    if(t===31&&a+b>0)rails.push([u,v,dx,dy])
   }
   if(x%2===0&&z>.45){ctx.fillStyle='#141630';ctx.fillRect(u-30*z,v-10*z,2*z,24*z);ctx.fillStyle='#ffcc86';ctx.beginPath();ctx.arc(u-29*z,v-10*z,2.7*z,0,7);ctx.fill()}
  }else if(t)objects.push([x,y,k,t,u,v])
 }
 rails.forEach(([u,v,dx,dy],i)=>{
  let f=1-Math.abs(1-(s.time*.68+i*.62)%2);
  ctx.save();ctx.translate(u+dx*f,v+dy*f);ctx.rotate(Math.atan2(dy,dx));ctx.scale(z,z);
  let w=32;
  ctx.fillStyle='#51e5da';ctx.fillRect(-w/2,-5,w,10);
  ctx.fillStyle='#20253b';ctx.fillRect(-w/2+3,-4,w-6,8);ctx.fillStyle='#fff9bd';ctx.fillRect(w/2-2,-4,2,8);ctx.restore()
 });
 traffic(objects,z);
 objects.sort((a,b)=>a[5]-b[5]);
 for(let [x,y,k,t,u,v,actor] of objects){
  if(actor){traveler(actor,u,v,z);continue}
  let w=(t===11?176:t===2?145:t===13?154:128)*z;
  if(s.sites[k]){
   diamond(u,v,54*z,'#814c44');ctx.fillStyle='#ffdfa8';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(Math.ceil(s.sites[k])+' с',u,v+4)
  }else{
   building(ctx,t,u,v+30*z,w,t===2?x:x+y,orientation(k));
   let pet=({2:10,4:8,32:12,35:15,36:11})[t];
   if(pet&&z>.55)figure(ctx,pet,u+12*z*Math.sin(s.time),v+21*z,15*z);
   let list=problems(k);if(list.length)bubbles.push([k,u,v-w*.63,list]);
  }
  hits.push([k,u,v,w])
 }
 if(preview)drawCoverage();else drawNeeds();
 if(s.month%5===3){ctx.fillStyle='#abc8ff77';for(let i=0;i<80;i++)ctx.fillRect(i*67%width,(i*71+s.time*185)%height,1,7)}
 ctx.fillStyle='rgba(255,209,127,'+(.085*(1-Math.cos(s.time*Math.PI/45)))+')';ctx.fillRect(0,0,width,height)
}
function pick(u,v){
 if(panel==='build')return closeMenu();
 let a=((u-width/2)/s.z+s.cx)/128,b=((v-height/2)/s.z+s.cy)/64;
 let x=Math.round(a+b),y=Math.round(b-a),k=x+','+y;
 if(!tool)for(let [id,X,Y,a,b] of bubbleHits.slice().reverse())if(Math.abs(X-u)<a&&Math.abs(Y-v)<b)return inspect(id);
 if(!tool)for(let [id,X,Y,w] of hits.slice().reverse())if(Math.abs(X-u)<w*.32&&v<Y+10*s.z&&v>Y-w*.53)return inspect(id);
 if(x<0||x>=48||y<0||y>=36)return;
 let t=s.tiles[k];
 if(!tool){if(t)inspect(k);else openMenu('build');return}
 if(tool===5){
  if(k==='0,5'||!t)return notice('Здесь нечего сносить');
  selected=k;return openMenu('demolish')
 }else{
  if(t){cancelPreview();return notice('Участок занят')}
  if(water(x,y)&&![1,31].includes(tool)){cancelPreview();return notice('Здесь можно построить мост')}
  if(![1,31].includes(tool))return propose(k);
  if(!purchase(tool))return;
  s.tiles[k]=tool;if(TIME[tool])s.sites[k]=TIME[tool]
 }
 commit()
}
function coords(e){let r=world.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
world.onpointerdown=e=>{world.setPointerCapture(e.pointerId);origin=coords(e);touches.set(e.pointerId,origin);moved=touches.size>1};
world.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 let [u,v]=coords(e),[x,y]=touches.get(e.pointerId);
 if(!moved&&Math.hypot(u-origin[0],v-origin[1])<7)return;
 moved=true;let old=s.z;
 if(touches.size===2){
  let [a,b]=[...touches].find(([id])=>id!==e.pointerId)[1];
  s.z=clamp(old*Math.hypot(u-a,v-b)/Math.max(1,Math.hypot(x-a,y-b)),.18,4);
  x=(x+a)/2;y=(y+b)/2;u=(u+a)/2;v=(v+b)/2
 }
 s.cx=clamp(s.cx+(x-width/2)/old-(u-width/2)/s.z,-2240,3008);s.cy=clamp(s.cy+(y-height/2)/old-(v-height/2)/s.z,0,2624);
 touches.set(e.pointerId,coords(e));dirty=true
};
world.onpointercancel=e=>touches.delete(e.pointerId);
world.onpointerup=e=>{if(!moved&&touches.has(e.pointerId))pick(...coords(e));touches.delete(e.pointerId);save()};
world.onwheel=e=>{e.preventDefault();s.z=clamp(s.z*Math.exp(-e.deltaY*.002),.18,4);dirty=true};

// The map and building sheet share one set of symbols and remedies.
const needs={
 'Нет дороги':['🛣️',1,'Соединить с въездом'],
 'Нет света':['⚡',43,'Генератор · 65 ₽'],
 'Нет воды':['💧',44,'Скважина · 55 ₽'],
 'Нет газа':['🔥',45,'Газгольдер · 60 ₽'],
 'Далеко за продуктами':['🛒',3,'Магазин в радиусе 4 клеток'],
 'Нужна школа':['🎓',8,'Школа в радиусе 6 клеток'],
 'Нужен автобус':['🚌',10,'Автостанция рядом'],
 'Нет больницы в квартале':['🏥',9,'Построить в этом квартале'],
 'Негде отдохнуть':['🌳',4,'Сквер рядом'],
 'Нет работы':['💼','jobs','Открыть биржу труда'],
 'Дым завода':['🌫️',35,'Посадить лес рядом'],
 'Пробки':['🚗',10,'Развить транспорт']
};
[15,16,17,18].forEach((t,i)=>needs['Нужны службы • '+TITLES[t]]=[['🚒','🚓','♻️','🚰'][i],t,TITLES[t]]);
function problems(k){
 if(s.tiles[k]===1)return city.net.has(k)?[]:['Нет дороги'];
 return city.issues[k]||(!city.online(k)?['Нет дороги']:[])
}
let bubbles=[];
function drawNeeds(){
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(let [k,x,y,list] of bubbles){
  const count=Math.min(s.z<.6?1:3,list.length),r=clamp(12*s.z,9,17);
  let w=r*(count*1.72+.38+(list.length>count?1.35:0));
  let left=x-w/2;
  ctx.fillStyle='#ffae91';ctx.beginPath();ctx.roundRect(left-2,y-r-2,w+4,r*2+4,r+2);ctx.fill();
  poly([[x-6,y+r],[x+6,y+r],[x,y+r+7]],'#ffae91');
  ctx.fillStyle='#fff4df';ctx.beginPath();ctx.roundRect(left,y-r,w,r*2,r);ctx.fill();
  ctx.fillStyle='#302042';ctx.font=r*1.28+'px system-ui';
  for(let i=0;i<count;i++)ctx.fillText(needs[list[i]][0],left+r*(1.05+i*1.72),y+1);
  if(list.length>count){ctx.font='bold '+r*.86+'px system-ui';ctx.fillText('+'+(list.length-count),left+w-r*.82,y)}
  bubbleHits.push([k,x,y,w/2+5,r+6])
 }
 ctx.restore()
}
let bubbleHits=[];
let preview=null;
function coverage(k,t){
 const connected=adj(k).some(q=>city.net.has(q)),ready=connected||[4,35,36].includes(t);
 const r=radius[t],area=t===9,utility=supplies[t];
 const cap=utility!=null?city.utilities[utility]+supplySize(t):[17,18].includes(t)?80+600*(city.count(t)+1):0;
 let used=0,homes=[];
 if(ready)for(let h of city.homes){
  if(cap&&city.online(h)){used+=s.families[h].length;if(used+(utility!=null&&!s.families[h].length?1:0)<=cap)homes.push(h)}
  else if(area?district(h)===district(k):r&&within(k,h,r))homes.push(h)
 }
 let label=t===41?(city.near(k,35,3)?'Лес рядом':'Нет леса в радиусе 3'):area?'Квартал '+district(k):r?(t===19?'Дым · ':'')+'Радиус '+r+' кл.':cap?'Сеть до '+cap+' жителей':BEDS[t]?BEDS[t]+' жителей':'Весь город';
 if(!ready)label+=' · Нет дороги';
 else if(area||r||cap)label+=' · Домов '+homes.length;
 if(t===4&&!connected)label+=' · Штату нужна дорога';
 if(t===35)label+=' · От дыма 3 кл.';
 return {k,t,homes,label,r,area,ready}
}
function cancelPreview(){
 preview=null;$('proposal').hidden=true;dirty=true
}
function propose(k){
 preview=coverage(k,tool);clearTimeout(toast);toast=null;stats();
 const el=$('proposal');el.hidden=false;
 el.innerHTML='<div>'+TITLES[tool]+(WORK[tool]?' · 💼 '+WORK[tool]:'')+'<small>'+preview.label+'</small><small>'+materials(tool)+'</small></div>'+(rotatable(tool)?button('turnDraft','↻ '+directions[draftTurn]):'')+'<button class="primary" data-act="place">✓ '+COST[tool]+' ₽</button><button data-act="cancel" aria-label="Отменить">×</button>';
 dirty=true
}
function place(){
 if(!preview||preview.t!==tool)return;
 let k=preview.k;
 if(s.tiles[k]||!purchase(tool))return;
 s.tiles[k]=tool;if(TIME[tool])s.sites[k]=TIME[tool];
 if(rotatable(tool))(s.turns??={})[k]=draftTurn;
 cancelPreview();commit()
}
function drawCoverage(){
 let {k,t,homes,r,area,ready}=preview,[x,y]=xy(k),[u,v]=point(x,y),z=s.z;
 const color=ready&&t!==19?'#60ffe2':'#ff966b';
 ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;
 if(area||r){
  ctx.beginPath();
  if(area){
   let a=Math.floor(x/12)*12-.5,b=Math.floor(y/12)*12-.5;
   for(let [dx,dy] of [[0,0],[12,0],[12,12],[0,12]])ctx.lineTo(...point(a+dx,b+dy));
   ctx.closePath()
  }else ctx.ellipse(u,v,Math.SQRT2*64*z*r,Math.SQRT2*32*z*r,0,0,Math.PI*2);
  ctx.fillStyle=color+'22';ctx.fill();ctx.stroke()
 }
 ctx.globalAlpha=.75;building(ctx,t,u,v+30*z,(t===2?145:128)*z,t===2?x:x+y,draftTurn,true);ctx.globalAlpha=1;
 diamond(u,v,58*z,color+'55');ctx.stroke();
 for(let h of homes){
  let [a,b]=point(...xy(h));
  diamond(a,b,62*z,color+'40');ctx.stroke();
  ctx.beginPath();ctx.arc(a,b-17*z,11,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillStyle='#102536';ctx.fillText(t===19?'×':'✓',a,b-17*z+6)
 }
 ctx.restore()
}
function river(){
 const z=s.z;
 if(point(16,0)[0]<0||point(10,36)[0]>width)return;
 // Smooth the stepped tile centreline without moving bridge anchors.
 const center=y=>13.06+1.52*Math.cos((y-4.24)*Math.PI/5)-.12*Math.cos(y*Math.PI*.4);
 const edge=(y,d)=>point(center(y)+d,y);
 function band(d,color){
  ctx.beginPath();
  for(let i=-4;i<=284;i++)ctx.lineTo(...edge(i/8,-d));
  for(let i=284;i>=-4;i--)ctx.lineTo(...edge(i/8,d));
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 band(1.22,'#1c3743');band(1.13,'#17263c');band(1.05,'#526686');band(.99,'#263354');
 band(.92,'#468eaa');band(.86,'#156889');band(.71,'#105278');band(.54,'#103960');
 ctx.save();ctx.lineCap='round';
 for(let i=0;i<220;i++){
  let y=(i*.163+s.time*.16)%36-.5,[u,v]=edge(y,.79*Math.sin(i*17));
  if(u< -30||u>width+30||v< -20||v>height+20)continue;
  ctx.strokeStyle=i%4?'#64e1f35c':'#b8effcaa';ctx.lineWidth=z*1.25;
  ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+z*(7+5*Math.sin(i+s.time)),v-.6*z);ctx.stroke()
 }
 for(let i=1;i<72;i++){
  let y=i*.5,side=i%3?1:-1,[u,v]=edge(y,side*1.03);
  if(u< -60||u>width+60||v< -60||v>height+60)continue;
  if(i%5){
   if(i%4===0){
    let [a,b]=edge(y,side*1.35);
    for(let n=0;n<3;n++){
     let h=(17+n*7)*z,x=a+(n-1)*11*z;
     ctx.fillStyle='#19233e';ctx.fillRect(x-z,b-h,2*z,h);
     for(let q=0;q<3;q++){
      let m=b-(q*6+5)*z;
      poly([[x-9*z,m],[x,m-h*.68],[x+10*z,m],[x,m+4*z]],['#103c43','#176155','#318779'][q])
     }
    }
   }
   for(let j=0;j<4;j++){
    ctx.fillStyle=['#297277','#174655','#49a594','#234153'][j];
    ctx.beginPath();ctx.ellipse(u+(j-2)*4*z,v-(j%2)*4*z,5*z,3*z,0,0,7);ctx.fill()
   }
  }else{
   let tone=i%2?'#ff9da7':'#ffc88b';
   ctx.fillStyle='#192342';ctx.fillRect(u-2*z,v-20*z,4*z,21*z);
   ctx.shadowBlur=14*z;ctx.shadowColor=tone;ctx.fillStyle=tone;ctx.fillRect(u-4*z,v-24*z,8*z,7*z);ctx.shadowBlur=0;
   for(let j=1;j<=9;j++){
    let [a,b]=edge(y,side*(.91-j*.068));
    ctx.globalAlpha=.68-j*.064;ctx.fillRect(a-5*z+3*z*Math.sin(j+s.time*3),b,12*z,z*2)
   }
   ctx.globalAlpha=1
  }
 }
 ctx.restore()
}

// A quarter-turn changes the entrance on the isometric ground plane.
// Keep the painted roof upright and draw the porch in front or behind it.
const directions=['↘','↙','↖','↗'];
function rotatable(t){return !!t&&![1,5,31,35,36].includes(t)}
function orientation(k){return (s.turns?.[k]||0)&3}
function building(g,t,x,y,w,n,d,guide=false){
 if(!rotatable(t))return sprite(g,t,x,y,w,n);
 g.save();g.translate(x,y-w*.22);g.scale(w/128,w/128);
 const back=d>=2,side=d===0||d===3?1:-1;
 function porch(){
  g.save();g.scale(side,back?-1:1);g.translate(-11,-5);
  function face(coords,color){
   g.beginPath();for(let [x,y] of coords)g.lineTo(x,y);g.closePath();g.fillStyle=color;g.fill()
  }
  face([[13,12],[30,4],[49,14],[32,22]],'#38253c');
  for(let j=0;j<4;j++){
   let x=19+j*4,y=12+j*2;
   face([[x,y],[x+10,y-5],[x+13,y-3.5],[x+3,y+1.5]],j%2?'#d39372':'#f9c88d')
  }
  for(let [a,b] of [[30,22],[49,13]]){
   g.fillStyle='#192744';g.fillRect(a,b-(back?0:10),2,10);
   g.fillStyle='#ffcb70';g.fillRect(a-1,b-(back?-8:12),4,4)
  }
  g.restore()
 }
 if(back)porch();
 g.save();g.scale(back?-side:side,1);
 sprite(g,t,back?4:-4,back?27:23,120,n);
 if(back){
  // The courtyard wall faces the player when the front is on the far side.
  g.transform(1,-.48,0,1,1,14);
  g.fillStyle='#24203d';g.fillRect(0,-18,36,19);
  g.fillStyle='#64547b';g.fillRect(0,-19,36,2);
  for(let j=0;j<4;j++){
   g.fillStyle=j%3?'#ffc280':'#6aaac2';g.fillRect(3+j*8,-14,5,7);
   g.fillStyle='#433454';g.fillRect(5+j*8,-14,1,7)
  }
 }
 g.restore();
 if(!back)porch();
 if(guide||d){
  g.save();g.translate(side*42,back?-21:21);g.rotate(Math.atan2(back?-1:1,side*2));
  g.beginPath();g.moveTo(10,0);g.lineTo(-5,-6);g.lineTo(-2,0);g.lineTo(-5,6);g.closePath();
  g.strokeStyle='#122337';g.lineWidth=3;g.stroke();g.fillStyle='#83ffe4';g.fill();g.restore()
 }
 g.restore()
}
let draftTurn=0;
