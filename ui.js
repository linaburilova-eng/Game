"use strict";
let pendingCity=null,panel='',category=0,page=0,toast,sceneIDs=[];
const sheet=$('sheet'),button=(act,text,style='')=>'<button class="'+style+'" data-act="'+act+'">'+text+'</button>',row=html=>'<div class="row">'+html+'</div>';
const person=id=>['Лена','Лев','Нина','Илья','Максим','Кира','Борис','Лера'][(id-1)%8]+' №'+id;
const signed=n=>(n>0?'+':'')+n;
function notice(t){$('tip').textContent=t;clearTimeout(toast);toast=setTimeout(()=>{toast=null;stats()},2900)}
function stats(){
 const c=city;
 $('stock').textContent='🪵 '+s.wood+'　🪨 '+s.stone+(s.order?'　⏳ '+Math.ceil(s.remaining)+' с':'');
 let html=[['👥',c.pop,'Жители'],['😊',c.mood+'%','Настроение'],['🪙',s.cash+' ₽','Казна']].map(([icon,n,title])=>title==='Настроение'?'<button class="feeling" data-act="mood" aria-label="Настроение '+n+'">'+(c.mood<70?'😟':'😊')+' '+n+' ›</button>':'<span aria-label="'+title+' '+n+'">'+icon+'<b>'+n+'</b></span>').join('')+button('speed',s.speed?'×'+s.speed:'▶');
 if($('stats').innerHTML!==html)$('stats').innerHTML=html;
 if(!toast)$('tip').textContent='Мес. '+s.month+'  ·  '+(s.speed?(c.utilities.includes(0)?'Нужны '+['⚡','💧','🔥'].filter((_,i)=>!c.utilities[i]).join(' '):c.pop>c.employed?'Без работы '+(c.pop-c.employed):c.pop>=Math.min(...c.utilities)?'Нужны ресурсы':c.pop>=c.capacity?'Нужно жильё':'Цель '+([...new Set(UNLOCK)].sort((a,b)=>a-b).find(n=>n>s.peak)||1000*(1+Math.floor(s.peak/1000)))):'Пауза');
 $('tool').hidden=!tool;if(tool)$('tool').textContent=TITLES[tool]+'  '+COST[tool]+' ₽  '+materials(tool)+' ×'
}
function commit(){evaluate();save();stats();dirty=true}
function closeMenu(){panel='';sheet.hidden=true;dirty=true}
function inspect(k){selected=k;page=0;openMenu('inspect')}
function openMenu(name){
 let c=city,title='',body='',t=s.tiles[selected],scroll=panel===name?sheet.scrollTop:0;
 panel=name;sheet.hidden=false;sheet.className=name==='scene'?'wide':'';
 if(name==='build'){clearTimeout(toast);toast=null;stats();return catalog()}
 if(name==='city')return dashboard(c,scroll);
 if(name==='tax'){title='Ставка налога';body=taxPanel(c)}else if(name==='mood'){title='Настроение';body=moodOverview(c)}else if(name==='stock'){
  title='Склад';
  body=tiles([['🪵','Дерево',s.wood],['🪨','Камень',s.stone],['🪚','Лесопилки','+'+c.timber+'/мес.'],['⛏️','Шахты','+'+c.rock+'/мес.']])+'<h3>Городская бригада</h3>';
  if(s.order)body+=progress(s.order==='wood'?'В лесу · сек.':'В шахте · сек.',30-Math.ceil(s.remaining),30)+'<small>Добыча продолжится и после выхода из игры.</small>';
  else body+=linkCard('wood',icon(35),'Заготовить дерево','В лесу · +6 за 30 с · бесплатно')+linkCard('stone',icon(42),'Добыть камень','В горной шахте · +6 за 30 с · бесплатно');
  body+='<h3>Своя добыча</h3>'+linkCard('solve41',icon(41),'Лесопилка','Нужны дорога и лес в радиусе 3')+linkCard('solve42',icon(42),'Шахта','Нужна дорога')+'<small>Каждый работник добывает 3 единицы в месяц.</small>'+button('river','≈ Посмотреть реку','full')
 }else if(name==='jobs'){

  title='Работа';
  body=employment(c)
 }else if(name==='staff'){
  if(!c.roster[workplace])return openMenu('jobs');
  t=s.tiles[workplace];title=TITLES[t];body=personnel(c,workplace)
 }else if(name==='council'){
  title='Совет';
  body=tiles([['🌿','Загрязнение',c.pollution+'%'],['🌾','Урожай',c.food],['🧺','Спрос',c.demand],['🪙','Торговля',signed(c.trade)+' ₽']])+
   progress('Продовольствие',c.food,c.demand);
  if(c.count(33)){
   body+=progress(['Лес и чистый воздух','Урожай не ниже спроса','Работа у каждого','Настроение от 85%'][s.level%4]+' · мес.',s.streak,3)+
    ['⚖️ Баланс','🌳 Чистый воздух','🌾 Субсидии'].map((v,i)=>button('policy'+i,v,i===s.policy?'primary full':'full')).join('')
  }else body+=linkCard('tab4',icon(33),'Построить мэрию','Откроет поручения и выбор политики');
  body+=linkCard('tab6',icon(32),'Сельское хозяйство','Фермы, теплицы и мельницы')
 }else if(name==='restore'){
  title='Заменить город?';
  body=tiles([['🌃','Сейчас','Мес. '+s.month],['💾','После замены','Мес. '+pendingCity.month]])+row(button('close','Отмена')+button('accept','Заменить','danger'))
 }else if(name==='demolish'){
  title='Снести здание?';
  body=tiles([['🪙','Возврат',Math.floor(COST[t]/2)+' ₽'],['🏠','Потеряют жильё',s.families[selected]?.length||0]])+row(button('close','Отмена')+button('destroy','Снести','danger'))
 }else if(name==='inspect'){
  title=TITLES[t];
  body='<div class="address">Квартал '+district(selected)+' · '+selected+'<b>'+MAINT[t]+' ₽/мес.</b></div>';
  if(rotatable(t))body+=button('turnBuilt','↻ Повернуть на 90° · Вход '+['вниз вправо','вниз влево','вверх влево','вверх вправо'][orientation(selected)],'full');
  if(t===41||t===42)body+='<div class="box">'+(t===41&&!c.near(selected,35,3)?'Посадите лес в радиусе 3 клеток':(t===41?'🪵 ':'🪨 ')+'+'+3*(c.workers[selected]||0)+' / мес.')+'</div>';
  if(s.sites[selected])body+=progress('Строительство · сек.',TIME[t]-Math.ceil(s.sites[selected]),TIME[t]);
  else{
   if(BEDS[t])body+=tiles([['👥','Жители',s.families[selected].length+' / '+BEDS[t]],[c.happy[selected]<70?'😟':'😊','Настроение дома',c.happy[selected]+'%']]);
   else if(WORK[t]){
    body+=progress('Сотрудники',c.workers[selected]||0,WORK[t]);
    if(c.roster[selected])body+=button('staff:'+selected,'💼 Управлять штатом','full');else body+=linkCard('tab0',icon(1),'Подключить дорогу','Для сотрудников')
   }
   if(BEDS[t])body+='<div class="box">'+housingStatus(c,selected)+'</div>';
   let list=problems(selected);
   if(BEDS[t])body+=commonMood(c,selected);
   if(BEDS[t])body+='<div class="networks">'+serviceNames.map((label,i)=>'<span class="'+(list.includes(label)?'missing':'')+'">'+['⚡ Свет','💧 Вода','🔥 Газ'][i]+(list.includes(label)?' −':' ✓')+'</span>').join('')+'</div>';
   if(supplies[t]!=null)body+='<div class="box">'+(c.online(selected)?'Подключено · на '+supplySize(t)+' жителей':'Нужна дорога до въезда')+'</div>';
   if(list.length){
    body+='<h3>Чего не хватает</h3>';
    for(let label of list){
     let [symbol,target,hint]=needs[label];
     if(list.includes('Нет дороги')&&[43,44,45].includes(target)){target=1;hint='Сначала подключить дорогу'}
     body+=linkCard(typeof target==='number'?'solve'+target:target,symbol,label+(BEDS[t]?' · −'+penalty(label)+' п.':''),hint)
    }
   }
   if(![1,31].includes(t))body+=button('scene',BEDS[t]?'🔑 Квартиры':'🚪 Заглянуть внутрь','primary full')
  }
  body+=row(button('zoom','⊕ Приблизить')+(selected==='0,5'?'':button('remove','Снести','danger')))
 }else if(name==='scene'){
  title=TITLES[t];sceneIDs=[];
  for(let [home,ids] of Object.entries(s.families))for(let id of ids)if((BEDS[t]?home:locationOf(id,home))===selected)sceneIDs.push(id);
  if(t===23)sceneIDs.push(...s.lost.slice((c.places[23]||[]).indexOf(selected)*60,((c.places[23]||[]).indexOf(selected)+1)*60));
  page=clamp(page,0,Math.max(0,Math.ceil(sceneIDs.length/3)-1));
  let shown=sceneIDs.slice(page*3,page*3+3);
  body='<canvas id="scene" width="1000" height="450"></canvas>'+row(button('prev','‹')+(page+1)+' / '+Math.max(1,Math.ceil(sceneIDs.length/3))+button('next','›'));
  if(!shown.length)body+='<p>Сейчас здесь никого нет</p>';
  for(let id of shown){
   let job=s.contracts[id],place=locationOf(id,selected);
   body+='<p>'+face(id)+person(id)+' · '+(profession(id))+' · '+(place==='street'?'Гуляет':TITLES[s.tiles[place]])+'</p>'
  }
 }else{
  title=name==='cards'?'Жители и животные':'Тихая излучина';
  body='<p>💾 '+statusText+'</p>'+row(button('export','Скачать город')+button('import','Из файла'))+'<div class="gestures">👆 Осмотр　↔ Карта　🤏 Масштаб</div>'+button('cards',name==='cards'?'Скрыть карточки':'Карточки');
  if(name==='more'){
   body+=button('restart','↻ Новый город','full');
   try{if(localStorage.getItem(previousKey))body+=button('previous','Открыть город из версии 8','full')}catch{}
  }
  if(name==='cards')for(let i=0;i<16;i++){
   let id=c.people[i];
   if(i<8&&!id)continue;
   body+='<div class="item"><canvas style="width:76px" width="152" height="152" data-face="'+(i<8?(id-1)%8:i)+'"></canvas>'+(i<8?person(id):['Корги','Ретривер','Кот','Лебедь','Корова','Овца','Курица','Кролик'][i-8])+'</div>'
  }
  body+='<h3>📰 Новости</h3>'+s.news.map(v=>'<p>'+String(v).replaceAll('<','&lt;')+'</p>').join('')
 }
 sheet.classList.add('visual');
 sheet.innerHTML='<h2>'+title+'<button aria-label="Закрыть" data-act="close">×</button></h2>'+(name==='scene'?'':banner(name,t))+body;
 sheet.scrollTop=scroll;
 for(let el of sheet.querySelectorAll('[data-icon]'))sprite(el.getContext('2d'),+el.dataset.icon,168,336,330);
 for(let el of sheet.querySelectorAll('[data-face]'))figure(el.getContext('2d'),+el.dataset.face,76,151,134);
 if(name==='inspect'&&rotatable(t)){
  const canvas=sheet.querySelector('.banner>canvas:nth-child(2)'),g=canvas.getContext('2d'),[x,y]=xy(selected);
  g.clearRect(0,0,336,336);building(g,t,168,315,295,t===2?x:x+y,orientation(selected),true)
 }
 if(name==='scene')scene()
}
function scene(){
 let g=$('scene').getContext('2d'),t=s.tiles[selected],park=[4,24,35,36].includes(t),bar=[20,21,34].includes(t),time=s.time+motion;
 g.clearRect(0,0,1000,450);
 if(park||bar)g.drawImage(images.places,0,park?627:0,1254,627,0,0,1000,450);
 else room(g,t)
 if(park){figure(g,11,730+95*Math.sin(time*.4),290,85);figure(g,11,590+95*Math.sin(time*.4),300,70)}
 if(t===32)for(let i=0;i<3;i++)figure(g,i+12,230+i*245,225,120);
 sceneIDs.slice(page*3,page*3+3).forEach((id,i)=>{
  if(BEDS[t]&&locationOf(id,selected)!==selected)return;
  let a=(id-1)%8,x=165+i*312,y=406;
  if(park&&i===0)return figure(g,a,x,323,152,true);
  if(park&&i===1){x+=100*Math.sin(time*.4);figure(g,8+id%2,x-120,y,97)}
  if((park||bar)&&i===2)return figure(g,a+8,x+13*Math.sin(time*5),y-18*Math.abs(Math.sin(time*5)),232,true);
  figure(g,a,x,y,205);
  if(bar&&i===1){g.fillStyle='#ffb345';g.fillRect(x+27,y-129+25*Math.sin(time*3),21,31)}
  if(bar&&i===Math.floor(time)%2){g.fillStyle='#fffaee';g.font='44px system-ui';g.fillText('•••',x-24,175)}
 })
}
const shelves=[
 ['🛣️','Дороги и транспорт',[1,31,10,25,5]],
 ['🏡','Жильё',[2,27,28,29,13,11,30]],
 ['🏪','Коммерческие здания',[3,38,20,34,22,26]],
 ['🌳','Парки и досуг',[4,24,36,35,21,12]],
 ['🏥','Городские службы',[8,9,15,16,23,33]],
 ['⚡','Коммуникации',[43,44,45,6,7,14,40,17,18]],
 ['🌾','Производство',[41,42,32,37,39,19]]
];
function catalog(){
 sheet.className='catalog';
 let [,title,types]=shelves[category];
 let tabs=shelves.map(([symbol,name],i)=>'<button data-act="tab'+i+'" aria-label="'+name+'" aria-pressed="'+(i===category)+'">'+symbol+'</button>').join('');
 let cards=types.map(i=>{
  let locked=s.peak<UNLOCK[i];
  return '<button class="lot" data-act="buy'+i+'" '+(locked?'disabled':'')+'><canvas width="180" height="180" data-icon="'+i+'"></canvas><strong>'+TITLES[i]+'</strong><small>'+materials(i)+'</small><small>'+(WORK[i]?'💼 '+WORK[i]+' ':'')+(supplies[i]!=null?'👥 '+supplySize(i):radius[i]?'◎ '+radius[i]:i===9?'Квартал':'')+'</small><b>'+(locked?'🔒 '+UNLOCK[i]+' 👥':i===5?'↩ 50%':COST[i]+' ₽')+'</b></button>'
 }).join('');
 sheet.innerHTML='<div class="rail">'+tabs+'</div><div class="caption">'+title+'<button aria-label="Закрыть" data-act="close">×</button></div><div class="lots">'+cards+'</div>';
 for(let el of sheet.querySelectorAll('canvas'))sprite(el.getContext('2d'),+el.dataset.icon,90,178,176);
 sheet.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
}
document.onclick=e=>{
 let a=e.target.closest('button')?.dataset.act;if(!a||!loaded)return;
 if(a.startsWith('home:'))return inspect(a.slice(5));
 if(a.startsWith('staff:')){workplace=a.slice(6);return openMenu('staff')}
 if(a.startsWith('fire:')){
  let id=+a.slice(5);if(s.contracts[id]!==workplace)return;
  s.manual=true;delete s.contracts[id];commit();return openMenu('staff')
 }
 if(a==='stock'&&preview)cancelPreview();
 if(a==='turnDraft'&&preview){draftTurn=(draftTurn+1)%4;return propose(preview.k)}
 if(a==='turnBuilt'&&panel==='inspect'){
  (s.turns??={})[selected]=(orientation(selected)+1)%4;
  save();dirty=true;return openMenu('inspect')
 }
 if(a==='place')return place();
 if(a==='cancel'){cancelPreview();tool=0;return stats()}
 if(a==='close')return closeMenu();
 if(a.startsWith('tab')){category=+a.slice(3);return openMenu("build")}
 if(a.startsWith('solve')){
  let target=+a.slice(5);
  category=shelves.findIndex(v=>v[2].includes(target));
  openMenu('build');
  let el=sheet.querySelector('[data-act=buy'+target+']');
  el.classList.add('recommended');el.scrollIntoView({block:'nearest',inline:'center'});return
 }
 if(a.startsWith('buy')){draftTurn=0;tool=+a.slice(3);closeMenu();notice(HELP[tool]+([1,5,31].includes(tool)?'':' · Выбери участок'));return stats()}
 if(a.startsWith('policy'))s.policy=+a.slice(6);
 else switch(a){
  case 'river':s.cx=576;s.cy=620;s.z=.62;closeMenu();break;
  case 'wood':case 'stone':
   if(s.order)return;
   s.order=a;s.remaining=30;closeMenu();notice(s.speed?'Бригада в пути':'Сними паузу для добычи');break;
  case 'speed':s.speed=({0:1,1:3,3:0})[s.speed];break;
  case 'pause':case 'normal':case 'fast':s.speed=({pause:0,normal:1,fast:3})[a];break;
  case 'tax':taxReturn=panel;draftTax=s.tax;return openMenu('tax');
  case 'minus':case 'plus':draftTax=clamp(draftTax+(a==='plus'?1:-1),5,20);return openMenu('tax');
  case 'rate10':case 'rate15':case 'rate20':draftTax=+a.slice(4);return openMenu('tax');
  case 'applyTax':s.tax=draftTax;commit();return openMenu(taxReturn);
  case 'backTax':return openMenu(taxReturn);
  case 'export':{
   let link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));
   link.download='Tihaya-'+s.month+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);return
  }
  case 'restart':pendingCity=start();return openMenu('restore');
  case 'previous':{
   try{pendingCity=JSON.parse(localStorage.getItem(previousKey));if(pendingCity)return openMenu('restore')}catch{}
   return
  }
  case 'accept':{
   let previous=s;
   try{s=pendingCity;evaluate();cancelPreview();closeMenu();tool=0;commit();notice('Город открыт')}
   catch{s=previous;evaluate();closeMenu();notice('Файл не подходит')}
   return
  }
  case 'import':$('backup').click();return;
  case 'store':save();closeMenu();return notice('Сохранено');
  case 'center':s.cx=12;s.cy=284;s.z=.93;closeMenu();break;
  case 'auto':s.manual=!s.manual;break;
  case 'all':{let old=s.manual;s.manual=false;evaluate();s.manual=old;break}
  case 'hire':{
   let id=+$('candidate').value,i=+$('post').value,post=city.roster[workplace][i];
   if(post.ids.length>=post.limit)return;
   s.manual=true;s.contracts[id]=workplace;s.roles[id]=i;break
  }
  case 'prev':case 'next':page+=a==='next'?1:-1;return openMenu('scene');
  case 'remove':return openMenu('demolish');
  case 'destroy':{
   let k=selected,t=s.tiles[k];if(!t||k==='0,5')return closeMenu();
   s.lost.push(...(s.families[k]||[]));delete s.families[k];delete s.turns?.[k];delete s.tiles[k];delete s.sites[k];s.cash+=Math.floor(COST[t]/2);
   closeMenu();return commit()
  }
  case 'zoom':{let [x,y]=xy(selected);s.cx=(x-y)*64;s.cy=(x+y)*32-20;s.z=2;closeMenu();break}
  case 'cards':return openMenu(panel==='cards'?'more':'cards');
  default:return openMenu(a)
 }
 commit();if(panel)openMenu(panel)
};
$('tool').onclick=()=>{tool=0;stats()};
let motion=0,last=performance.now();
let activity=performance.now(),pausedAway=false;
function suspend(){
 if(!loaded||pausedAway)return;
 pausedAway=true;$('resume').hidden=false;save()
}
function resume(){
 if(document.hidden||!pausedAway)return;
 const message=settleAbsence();
 stats();dirty=true;
 if(panel&&!['restore','demolish'].includes(panel))openMenu(panel);
 if(message)notice(message);
 pausedAway=false;$('resume').hidden=true;last=activity=performance.now()
}
for(let event of ['pointerdown','pointermove','keydown','wheel'])document.addEventListener(event,()=>activity=performance.now(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
window.addEventListener('pagehide',suspend);
window.addEventListener('blur',suspend);
$('resume').onclick=resume;
assets.then(()=>{
 loaded=true;activity=last=performance.now();
 const message=settleAbsence();commit();
 notice(message||(city.utilities.includes(0)?'Нажми на настроение вверху':statusText));
 setInterval(()=>{
  const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;
  if(document.hidden||pausedAway)return;
  if(now-activity>60000){suspend();return}
  if(!panel&&!preview&&s.speed){let sec=Math.floor(s.time);tick(dt*s.speed);if(sec!==Math.floor(s.time))stats();dirty=true}
  else if(panel==="scene"&&s.speed){motion+=dt*s.speed;scene()}
  if(dirty){draw();dirty=false}
 },66)
}).catch(()=>{$('tip').textContent='Не загрузились картинки. Проверьте папку игры.'})

$('backup').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const previous=s;
 try{
  const data=JSON.parse(await file.text());
  if(data.tiles['0,5']!==1||!Number.isFinite(data.cash)||!Number.isFinite(data.month)||!Array.isArray(data.news)||!data.contracts||!data.families||!data.sites||!Array.isArray(data.lost))throw Error();
  if(!Object.keys(data.tiles).every(k=>/^\d+,\d+$/.test(k)&&Number.isInteger(data.tiles[k])&&TITLES[data.tiles[k]]))throw Error();
  if(!Object.values(data.families).every(ids=>Array.isArray(ids)&&ids.every(Number.isInteger))||!data.lost.every(Number.isInteger))throw Error();
  for(let k in empty())if(typeof empty()[k]==='number'&&!Number.isFinite(data[k]))throw Error();
  for(let k of Object.keys(data.sites))if(!Number.isFinite(data.sites[k]))throw Error();
  pendingCity=data;openMenu('restore')
 }catch{s=previous;evaluate();closeMenu();notice('Файл не подходит. Город не изменён')}
 finally{e.target.value=''}
};
function panorama(el,c){
 const g=el.getContext('2d');
 g.scale(2,2);
 for(let i=0;i<80;i++){
  g.fillStyle=i%4?'#fff9':'#ffb0dd';g.fillRect(i*137%400,i*i*13%86,1.3,1.3)
 }
 g.shadowColor='#ffe2ab';g.shadowBlur=30;g.fillStyle='#ffedcd';
 g.beginPath();g.arc(303,43,21,0,7);g.fill();g.shadowBlur=0;
 for(let i=0;i<36;i++){
  let h=16+i*29%51;
  g.fillStyle=i%2?'#383066':'#282555';g.fillRect(i*12,114-h,14,h);
  for(let j=0;j<h-5;j+=6){
   g.fillStyle=(j+i)%3?'#9282ca':'#ffb778';g.fillRect(i*12+4,118-h+j,3,2)
  }
 }
 const blocks=c.active.map(k=>s.tiles[k]).filter(t=>![1,31,35,36].includes(t));
 for(let i=0;i<9;i++){
  let t=blocks[i%blocks.length]||35;
  sprite(g,t,i*53-12,139+(i%2)*18,106,i)
 }
}
function dashboard(c,scroll){
 sheet.className='overview';
 const services=[
  ['Жильё',2,c.capacity,'#ff93b9',1],['Энергия',6,c.utilities[0],'#ffd166',5],
  ['Вода',7,c.utilities[1],'#60ccff',5],['Газ',14,c.utilities[2],'#b598ff',5]
 ];
 const meters=services.map(([name,t,max,color,tab])=>{
  let low=c.pop>max;
  return `<button data-act="${tab===5?'solve'+({6:43,7:44,14:45}[t]):'tab'+tab}" class="meter" style="--ink:${low?'#ff697d':color}">
    <canvas width="336" height="336" data-icon="${t}"></canvas>
    <div>${name} <span>›</span><strong>${low?'↓ ':''}${c.pop} <small>/ ${max}</small></strong></div>
    <i><em style="width:${max?Math.min(100,c.pop*100/max):0}%"></em></i></button>`
 }).join('');
 const rate=[['pause','II',0],['normal','×1',1],['fast','×3',3]].map(([a,label,v])=>button(a,label,v===s.speed?'primary':'')).join('');
 const ledger=[['Налоги',c.income,'#67f0cd'],['Торговля',c.trade,'#81baff'],['Расходы',-c.cost,'#ff91ac']];
 const total=Math.max(1,...ledger.map(r=>Math.abs(r[1])));
 sheet.innerHTML=`
 <div class="sky"><canvas width="800" height="316"></canvas>
 <div class="skyName">Тихая излучина<small>Месяц ${s.month}</small></div>
 <button data-act="close" aria-label="Закрыть">×</button>
 <div class="strip"><span>👥 ${c.pop}</span><span>😊 ${c.mood}%</span><span>🪙 ${s.cash} ₽</span></div></div>
 <div class="dash">
 <div class="tempo"><span>🚗 Пробки <b>${c.congestion}%</b></span>${rate}</div>
 <div class="meters">${meters}</div>
 ${button('mood','😊 '+c.mood+'% · Что улучшить?','moodLink')}
 <div class="money">
 <div class="headline">За месяц <b style="color:${c.profit<0?'#ff91ac':'#67f0cd'}">${signed(c.profit)} ₽</b></div>
 ${ledger.map(([label,n,color])=>`<div class="entry" style="--ink:${color}">${label}<i><em style="width:${Math.abs(n)*100/total}%"></em></i><strong>${signed(n)} ₽</strong></div>`).join('')}
 ${button('tax','Налог '+s.tax+'% · Изменить ›','full moodLink')}
 </div>
 <div class="actions">${button('center','◎  К центру')+button('store','✓  Сохранить','primary')}</div></div>`;
 panorama(sheet.querySelector('.sky canvas'),c);
 for(let el of sheet.querySelectorAll('[data-icon]'))sprite(el.getContext('2d'),+el.dataset.icon,168,336,330);
 sheet.scrollTop=scroll
}
function icon(t){return '<canvas data-icon="'+t+'" width="336" height="336"></canvas>'}
function face(id){return '<canvas width="152" height="152" data-face="'+((id-1)%8)+'"></canvas>'}
function linkCard(action,picture,label,hint){
 return button(action,'<span>'+picture+'</span><div>'+label+'<small>'+hint+'</small></div>›','linkCard')
}
function tiles(data){
 return '<div class="summary">'+data.map(([symbol,label,value])=>'<div><span>'+symbol+'</span><div><small>'+label+'</small><b>'+value+'</b></div></div>').join('')+'</div>'
}
function progress(label,n,max){
 return '<div class="box"><div class="address">'+label+'<b>'+n+' / '+max+'</b></div><div class="track"><div style="width:'+clamp(100*n/Math.max(1,max),0,100)+'%"></div></div></div>'
}
function banner(name,t){
 const pic={tax:33,mood:4,jobs:26,council:33,stock:41,more:12,cards:4,restore:33}[name]||t;
 const people=name==='mood'||name==='jobs'?[1,2,3]:name==='cards'?[2,4]:name==='inspect'?(s.families[selected]||[]).slice(0,3):[];
 return '<div class="banner">'+icon(name==='council'?35:4)+icon(pic)+icon(name==='jobs'?3:35)+'<div>'+people.map(face).join('')+'</div></div>'
}
function room(g,t){
 const home=BEDS[t],rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 rect(0,0,1000,450,'#362f55');
 for(let i=0;i<1000;i+=45)rect(i,0,2,298,'#493859');
 rect(0,286,1000,164,'#774858');
 for(let i=290;i<450;i+=30)rect(0,i,1000,3,'#562e48');
 rect(0,270,1000,18,'#211934');
 rect(272,20,456,225,'#1c1738');
 let sky=g.createLinearGradient(0,26,0,200);
 sky.addColorStop(0,'#262555');sky.addColorStop(1,'#e88d97');
 rect(282,30,436,200,sky);
 for(let i=0;i<7;i++)sprite(g,[30,11,13,26][i%4],329+i*57,224,112+i%3*15);
 for(let i=390;i<=610;i+=110)rect(i,25,9,210,'#2d2041');
 rect(263,227,474,13,'#936072');
 for(let i=0;i<3;i++){
  rect(38,60+i*74,162,10,'#996071');
  for(let j=0;j<8;j++)rect(45+j*20,24+i*74,15,36,['#68babb','#d8807e','#ffc488'][(i+j)%3])
 }
 rect(888,65,8,232,'#23162e');
 g.save();g.shadowBlur=65;g.shadowColor='#ffc677';rect(842,52,98,58,'#ffcf91');g.restore();
 rect(306,240,390,95,home?'#af597a':'#704452');
 rect(294,291,414,47,home?'#fb958e':'#c48673');
 if(home){rect(335,249,75,47,'#ffc386');rect(582,249,75,47,'#82cfcd')}
 else sprite(g,t,500,270,140)
}
let workplace='';
function profession(id){
 return city.roster[s.contracts[id]]?.[s.roles[id]]?.name||'Ищет работу'
}
function employment(c){
 let keys=Object.keys(c.roster);
 let html=tiles([['💼','Без работы',c.pop-c.employed],['🏪','Вакансии',c.jobs-c.employed],['🏠','Без жилья',s.lost.length],['🛏️','В приюте',c.sheltered]])+
 progress('Трудоустройство',c.employed,c.pop)+row(button('auto','Автонайм '+(s.manual?'выкл':'вкл'),s.manual?'':'primary')+button('all','Заполнить места'));
 if(c.wait.length)html+='<h3>Ищут работу</h3><div class="faces">'+c.wait.slice(0,12).map(id=>'<div>'+face(id)+person(id)+'</div>').join('')+'</div>';
 if(c.pop-c.employed>c.wait.length)html+=linkCard('tab0',icon(1),'Нет пути до работы','Подключите дома к дороге');
 if(c.jobs===c.employed)html+=linkCard('tab2',icon(3),'Создать рабочие места','Построить магазин');
 if(s.lost.length)html+=linkCard('tab1',icon(2),'Построить жильё','Для жителей без дома');
 return html+'<h3>Выбери место работы</h3>'+keys.map(k=>linkCard('staff:'+k,icon(s.tiles[k]),TITLES[s.tiles[k]]+' · '+k,'Занято '+c.workers[k]+' из '+WORK[s.tiles[k]]+' · Свободно '+(WORK[s.tiles[k]]-c.workers[k]))).join('')
}
function personnel(c,k){
 const posts=c.roster[k],pool=[...c.wait,...Object.keys(s.contracts).map(Number)];
 let html=button('jobs','‹ Все предприятия')+progress('Занято · '+k,c.workers[k],WORK[s.tiles[k]]);
 let free=posts.map((p,i)=>p.ids.length<p.limit?'<option value="'+i+'">'+p.name+' · мест '+(p.limit-p.ids.length)+'</option>':'').join('');
 if(free&&pool.length){
  html+='<div class="box">Найм и перевод<select id="candidate" aria-label="Житель">'+pool.map(id=>'<option value="'+id+'">'+person(id)+' · '+profession(id)+(s.contracts[id]?' · '+s.contracts[id]:'')+'</option>').join('')+'</select><select id="post" aria-label="Должность">'+free+'</select>'+button('hire','Назначить','primary full')+'</div>'
 }else html+='<div class="box">'+(free?'Жители ещё не заселились':'Все места заняты')+'</div>';
 html+='<small>Ручное назначение и увольнение отключают автонайм.</small>';
 return html+posts.map(p=>'<div class="box"><div class="address">'+p.name+'<b>'+p.ids.length+' / '+p.limit+'</b></div>'+p.ids.map(id=>'<div class="employee">'+face(id)+person(id)+button('fire:'+id,'Уволить','danger')+'</div>').join('')+'</div>').join('')
}
function projectedMood(c,rate,k){
 const score=h=>homeScore(c.issues[h],c.pollution,rate);
 if(k)return score(k);
 let total=40*c.sheltered;
 for(let h of c.homes)total+=s.families[h].length*score(h);
 return Math.round(total/Math.max(1,c.pop))
}
function commonMood(c,k){
 if(!k&&!c.pop)return '<div class="box">Пока нет жителей</div>';
 const actual=k?c.happy[k]:c.mood;
 const neutral=projectedMood(c,10,k),delta=actual-neutral;
 const air=Math.round(-c.pollution/12);
 let html='';
 if(delta){
  const high=delta<0;
  html+='<div class="why '+(high?'loss':'')+'"><strong>'+
   (high?'Высокий налог ':'Низкий налог ')+s.tax+'% · '+(high?'−':'+')+Math.abs(delta)+' п.</strong>'+
   '<div>При налоге 10% '+(k?'в доме':'в городе')+' было бы <b>'+neutral+'%</b></div>'+
   '<div class="calc">'+neutral+'% '+(high?'−':'+')+' '+Math.abs(delta)+' п. = '+actual+'%</div>'+
   button('tax','Сравнить ставки ›','full')+'</div>'
 }else if(actual===98&&!air&&s.tax===10&&!(k?c.issues[k].length:s.lost.length)){
  html+='<div class="box">💚 Жители довольны. При налоге 10% и без жалоб настроение составляет 98%.</div>'
 }
 if(air)html+=linkCard('solve35','🌿','Загрязнение · −'+Math.abs(air)+' п.','Посадить лес или построить очистные');
 return html
}
let draftTax=10,taxReturn='city';
function taxPanel(c){
 const k=taxReturn==='inspect'?selected:null;
 const change=(title,old,next,unit)=>'<div class="address">'+title+'<b>'+old+unit+' → '+next+unit+'</b></div>';
 const profit=taxIncome(c.employed,draftTax)+c.trade-c.cost;
 let html='<div class="box">Сейчас налог <b>'+s.tax+'%</b><div class="tempo">'+button('minus','−')+'<strong>'+draftTax+'%</strong>'+button('plus','+')+'</div>'+
 row([10,15,20].map(v=>button('rate'+v,v+'%',draftTax===v?'primary':'')).join(''))+'</div>';
 html+='<h3>Если выбрать '+draftTax+'%</h3><div class="box forecast">'+
 (k?change('🏠 Этот дом',c.happy[k],projectedMood(c,draftTax,k),'%'):'')+
 change('😊 Весь город',c.mood,projectedMood(c,draftTax),'%')+
 change('🪙 Баланс за месяц',signed(c.profit),signed(profit),' ₽')+'</div>'+
 '<small>При текущем числе работников и расходах. Каждый пункт налога сверх 10% снижает настроение в домах на 4 пункта.</small>'+
 button('applyTax','Применить '+draftTax+'%','full primary')+button('backTax','Назад без изменений','full');
 return html
}
function moodOverview(c){
 let counts=new Map();
 for(let k of c.homes){
  const n=s.families[k].length;
  if(n)for(let label of c.issues[k])counts.set(label,(counts.get(label)||0)+n)
 }
 let html=tiles([[c.mood<70?'😟':'😊','Настроение',c.mood+'%'],['👥','Жители',c.pop]])+
 commonMood(c);
 if(s.lost.length)html+=linkCard('tab1',icon(2),'Без жилья · '+s.lost.length,'В приюте 40%, на улице 0%. Построить жильё');
 const ranked=[...counts].sort(([a,x],[b,y])=>penalty(b)*y-penalty(a)*x);
 if(ranked.length)html+='<h3>Жалобы жителей</h3>';
 for(let [label,n] of ranked){
  const [symbol,target,hint]=needs[label];
  let online=c.homes.some(k=>c.online(k)&&c.issues[k].includes(label));
  const road=!online&&serviceNames.includes(label);
  html+=linkCard(road?'solve1':typeof target==='number'?'solve'+target:target,symbol,label+' · −'+penalty(label)+' п.',n+' чел. · '+(road?'Сначала подключить дорогу':hint))
 }

 const homes=c.homes.filter(k=>s.families[k].length).sort((a,b)=>c.happy[a]-c.happy[b]);
 if(homes.length)html+='<h3>Настроение по домам</h3>';
 for(let k of homes.slice(0,5))html+=linkCard('home:'+k,icon(s.tiles[k]),TITLES[s.tiles[k]]+' · '+c.happy[k]+'%','Квартал '+district(k)+' · '+k+' · Разобрать причины');
 return html
}
