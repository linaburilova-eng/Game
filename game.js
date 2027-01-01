"use strict";
const $=id=>document.getElementById(id), key="tihaya.phone.9",previousKey="tihaya.phone.3";
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),xy=k=>k.split(',').map(Number), adj=k=>{let [x,y]=xy(k);return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].map(String)};
const water=(x,y)=>[0,1].includes(x-RIVER[y%10]), district=k=>{let [x,y]=xy(k);return 1+Math.floor(x/12)+4*Math.floor(y/12)};
const empty=()=>({tiles:{},families:{},contracts:{},sites:{},lost:[],cash:360,tax:10,peak:9,next:10,month:1,time:0,speed:1,policy:0,level:0,streak:0,manual:false,news:[],cx:12,cy:284,z:.93});
const MONTH=60;
for(const [id,title,cost,upkeep,profession,help] of [
 [41,'Лесопилка',110,5,'Лесоруб','Лес в радиусе 3 · до 12 дерева/мес.'],
 [42,'Шахта',150,6,'Шахтёр','У дороги · до 12 камня/мес.']
]){
 TITLES[id]=title;COST[id]=cost;MAINT[id]=upkeep;TIME[id]=25;
 WORK[id]=4;PROFESSIONS[id]=profession;HELP[id]=help;UNLOCK[id]=0
}
const serviceNames=['Нет света','Нет воды','Нет газа'];
const supplies={6:0,40:0,7:1,14:2,43:0,44:1,45:2};
const supplySize=t=>t>=43?24:144;
for(let [id,title,price,role] of [[43,'Генератор',65,'Электрик'],[44,'Скважина',55,'Водопроводчик'],[45,'Газгольдер',60,'Техник']]){
 TITLES[id]=title;COST[id]=price;MAINT[id]=2;TIME[id]=12;
 WORK[id]=2;PROFESSIONS[id]=role;HELP[id]='У дороги · на 24 жителя';UNLOCK[id]=0
}
function recipe(t){
 if(t===5)return [0,0];
 if(t===1)return [0,1];
 if(t===31)return [1,2];
 if(t===35)return [0,1];
 return [Math.ceil(Math.sqrt(COST[t])*.75),Math.ceil(COST[t]/38+1)]
}
function materials(t){
 const [wood,stone]=recipe(t);return (wood?'🪵 '+wood+' ':'')+(stone?'🪨 '+stone:'')
}
function purchase(t){
 let [w,r]=recipe(t);
 if(s.cash<COST[t]){notice('Недостаточно денег');return false}
 if(s.wood<w||s.stone<r){notice('Не хватает материалов · Открой склад');return false}
 s.cash-=COST[t];s.wood-=w;s.stone-=r;return true
}
function inventory(){
 for(let type of ['wood','stone'])if(!Number.isSafeInteger(s[type])||s[type]<0)s[type]=32;
 if(!['wood','stone'].includes(s.order)||!Number.isFinite(s.remaining)||s.remaining<=0){s.order=null;s.remaining=0}
}
function start(){
 let a=empty();
 for(let x=0;x<8;x++)a.tiles[[x,5]]=1;
 for(let [i,x] of [3,5,6].entries()){a.tiles[[x,4]]=2;a.families[[x,4]]=[1+i*3,2+i*3,3+i*3]}
 a.tiles['2,3']=35;a.tiles['1,3']=35;a.tiles['4,4']=4;a.tiles['4,6']=3;
 for(let x=17;x<=20;x++)for(let y=13;y<=15;y++)a.tiles[[x,y]]=35;
 return a
}
function importOld(text){
 let a=empty(),fields={};
 for(let m of text.matchAll(/^(\w+)=([\s\S]*?)(?=^\w+=|(?![\s\S]))/gm)){
  let raw=m[2].trim().replace(/Vector2i?\(\s*(-?[\d.]+),\s*(-?[\d.]+)\)/g,'"$1,$2"').replace(/([{,]\s*)(\d+)\s*:/g,'$1"$2":');
  try{fields[m[1]]=JSON.parse(raw)}catch{}
 }
 let [tiles,cash,pop,month,tax,elapsed]=fields.state;
 if(tiles['0,5']!==1||!fields.households||!Number.isFinite(cash))throw Error('save');
 Object.assign(a,{tiles,cash,month,tax,families:fields.households,next:fields.next_id,lost:fields.displaced||[],time:fields.clock_time||elapsed,sites:fields.sites||{},contracts:fields.contracts||{}});
 for(let k of ['peak','manual','level','streak','policy','news'])if(fields[k]!=null)a[k]=fields[k];
 if(fields.camera){[a.cx,a.cy]=xy(fields.camera[0]);a.speed=fields.camera[2]}
 if(Object.values(a.families).flat().length+a.lost.length!==pop)throw Error('population');
 return a
}
let statusText='Автосохранение включено',s;
try{
 let current=localStorage.getItem(key);
 if(current)s=JSON.parse(current)
}catch{statusText='Не удалось открыть сохранение'}
s=s||start();
function save(){
 s.savedAt=Date.now();
 try{localStorage.setItem(key,JSON.stringify(s))}
 catch{$('alert').hidden=false;$('alert').textContent='Safari не разрешает сохранить игру'}
}
function report(t){s.news.unshift('Месяц '+s.month+' · '+t);s.news.length=Math.min(8,s.news.length)}
let city;
// Fixed posts per workplace. Existing contracts keep their roles across hires and saves.
const specialties={43:'Механик',44:'Механик',45:'Слесарь',41:'Столяр,Разнорабочий',42:'Геолог,Разнорабочий',
 3:'Кассир,Кладовщик,Грузчик,Охранник,Разнорабочий',4:'Садовник',
 6:'Электрик,Механик',7:'Водопроводчик,Лаборант',8:'Педагог,Повар,Психолог,Завхоз',9:'Медсестра,Хирург,Санитар,Лаборант',
 10:'Механик,Диспетчер',12:'Механик,Кассир',14:'Инженер,Слесарь',15:'Водитель,Спасатель',16:'Патрульный,Следователь',
 17:'Сортировщик,Разнорабочий',18:'Лаборант,Слесарь',19:'Сварщик,Токарь,Разнорабочий',20:'Официант,Пекарь',21:'Кассир,Администратор',
 22:'Консультант,Охранник,Грузчик',23:'Психолог,Повар',25:'Охранник',26:'Бухгалтер,Программист,Аналитик',
 32:'Тракторист,Разнорабочий',33:'Юрист,Экономист',34:'Официант,Музыкант',37:'Садовник,Разнорабочий',38:'Грузчик,Кладовщик',
 39:'Механик,Разнорабочий',40:'Электрик,Инженер'
};
WORK[4]=2;PROFESSIONS[4]='Дворник';
const occupations=t=>[PROFESSIONS[t],...specialties[t].split(',')];
const radius={3:4,4:4,8:6,10:6,12:8,15:8,16:8,19:4,20:6,21:6,22:7,24:5,34:6,35:6,36:6,38:5};
const within=(a,b,r)=>{let [x,y]=xy(a),[u,v]=xy(b);return (x-u)**2+(y-v)**2<=r*r};
function staffBuildings(eligible,workers){
 const roster={},work={},roles={},wait=[];
 for(let k in workers){
  let t=s.tiles[k],names=occupations(t);
  roster[k]=names.map((name,i)=>({name,limit:Math.ceil((WORK[t]-i)/names.length),ids:[]}))
 }
 function assign(id,k){
  if(!Object.hasOwn(roster,k)||workers[k]>=WORK[s.tiles[k]])return false;
  let posts=roster[k],i=s.contracts[id]===k?s.roles?.[id]:null;
  if(!Number.isInteger(i)||!posts[i]||posts[i].ids.length>=posts[i].limit){
   i=posts.reduce((best,p,j)=>p.ids.length/p.limit<posts[best].ids.length/posts[best].limit?j:best,0)
  }
  posts[i].ids.push(id);workers[k]++;roles[id]=i;work[id]=k;return true
 }
 for(let id of eligible)if(!assign(id,s.contracts[id]))wait.push(id);
 let cursor=0;
 if(!s.manual){
  let available=Object.keys(workers).filter(k=>workers[k]<WORK[s.tiles[k]]);
  while(cursor<wait.length&&available.length){
   for(let k of available){if(cursor===wait.length)break;assign(wait[cursor++],k)}
   available=available.filter(k=>workers[k]<WORK[s.tiles[k]])
  }
 }
 s.contracts=work;s.roles=roles;
 return {roster,work,wait:wait.slice(cursor)}
}
function penalty(label){return label==='Пробки'||label.startsWith('Нужны службы')?3:12}
function homeScore(list,pollution,rate){
 return clamp(98+Math.round(-pollution/12)-4*(rate-10)-list.reduce((sum,label)=>sum+penalty(label),0),0,100)
}
function taxIncome(employed,rate){return Math.round(employed*rate*.32)}
function evaluate(){
 inventory();
 const active=Object.keys(s.tiles).filter(k=>!s.sites[k]),net=new Set(['0,5']);
 for(let k of net)for(let q of adj(k))if(s.tiles[q]===1)net.add(q);
 let online=k=>[4,35,36].includes(s.tiles[k])||adj(k).some(q=>net.has(q));
 let homes=[],workers={},issues={},happy={},capacity=0,jobs=0,cost=0,places={},people=[...s.lost],eligible=[...s.lost];
 for(let k of active){
  let t=s.tiles[k];cost+=MAINT[t];
  if(BEDS[t]){homes.push(k);let f=s.families[k]??=[];people.push(...f);if(online(k)){capacity+=BEDS[t];eligible.push(...f)}}
  if(!online(k))continue;
  (places[t]??=[]).push(k);
  if(WORK[t]&&adj(k).some(q=>net.has(q))){workers[k]=0;jobs+=WORK[t]}
 }
 const {roster,work,wait}=staffBuildings(eligible,workers);
 let pop=people.length,employed=Object.keys(work).length,count=t=>places[t]?.length||0,staff=t=>(places[t]||[]).reduce((a,k)=>a+workers[k],0);
 let near=(k,t,r=radius[t])=>(places[t]||[]).some(q=>within(k,q,r));
 let utilities=[0,0,0];
 for(let [t,i] of Object.entries(supplies))utilities[i]+=supplySize(+t)*count(t);
 let congestion=clamp(Math.round(100*employed/(net.size*6+count(10)*80+count(25)*150+count(31)*15))-40,0,90);
 if(!count(33))s.policy=0;
 let pollution=clamp(20*count(19)+4*count(6)+Math.floor(congestion/3)-count(35)*5-count(36)*2-count(17)*3-count(18)*4-(s.policy===1?35:0),0,100);
 let grain=staff(32)*[4,6,5,2][Math.floor((s.month-1)/3)%4],food=Math.floor((grain+staff(37)*5+Math.min(grain,staff(39)*4))*(s.policy===2?1.5:1));
 let demand=Math.ceil(pop/4)+count(20)*3+count(34)*2,trade=food>demand?Math.min(food-demand,staff(38)*6):2*Math.min(0,food-demand+12);
 cost+=s.policy?12+Math.ceil(pop*.08):0;
 trade=Math.round(trade*.55);
 const timber=(places[41]||[]).reduce((n,k)=>n+(near(k,35,3)?workers[k]*3:0),0),rock=staff(42)*3;
 let income=taxIncome(employed,s.tax),profit=income+trade-cost,total=0,served=0;
 for(let k of homes){
  let f=s.families[k],list=issues[k]=[];
  if(!online(k))list.push('Нет дороги');else served+=f.length;
  utilities.forEach((v,i)=>{if(!online(k)||served+(f.length?0:1)>v)list.push(serviceNames[i])});
  if(!near(k,3)&&!near(k,22)&&!near(k,38))list.push('Далеко за продуктами');
  if(s.peak>=40&&!near(k,8))list.push('Нужна школа');
  if(s.peak>=75&&!near(k,10))list.push('Нужен автобус');
  if(s.peak>=100&&!places[9]?.some(q=>district(q)===district(k)))list.push('Нет больницы в квартале');
  if(![4,12,24,20,21,22,34,35,36].some(t=>near(k,t)))list.push('Негде отдохнуть');
  if(f.some(id=>!work[id]))list.push('Нет работы');
  for(let t of [15,16,17,18])if(t<17?s.peak>=150&&!near(k,t):served>80+600*count(t)){list.push('Нужны службы • '+TITLES[t])}
  if(pollution&&near(k,19)&&!near(k,35,3))list.push('Дым завода');
  if(congestion>60){list.push('Пробки')}
  happy[k]=homeScore(list,pollution,s.tax);
  total+=f.length*happy[k]
 }
 let sheltered=Math.min(s.lost.length,count(23)*60),mood=Math.round((total+40*sheltered)/Math.max(1,pop));
 city={timber,rock,roster,active,net,online,homes,people,pop,capacity,workers,jobs,employed,wait,cost,places,issues,happy,utilities,mood,profit,count,near,trade,food,demand,pollution,income,congestion,sheltered};
 city.outings=[4,24,20,21,34,38,12,36,35,3].flatMap(t=>places[t]||[]).filter(k=>adj(k).some(q=>net.has(q)));
 refreshRoutes()
}
function month(){
 let c=city;s.cash+=c.profit;s.month++;
 if(c.count(33)){
  let ok=[!c.pollution&&c.count(35),c.food>=c.demand,c.employed===c.pop,c.mood>=85][s.level%4];
  s.streak=ok&&c.pop>=9?s.streak+1:0;
  if(s.streak>=3){s.streak=0;s.level++;let reward=35+Math.min(s.level*5,150);s.cash+=reward;report('Награда совета +'+reward+' ₽')}
 }
 for(let k of c.homes)if(!c.online(k)||c.happy[k]<45)s.families[k].pop();
 evaluate()
}
function migrationLimit(c){
 return Math.max(0,Math.min(...c.utilities,c.jobs+Math.max(3,Math.floor(c.jobs/12)))-c.pop)
}
function housingProblem(c,k){
 if(!c.online(k))return 'Подключите дом к дороге';
 if(s.lost.length)return c.happy[k]<50?'Поднимите настроение дома до 50%':'';
 let i=c.utilities.findIndex(n=>n<=c.pop);
 if(i>=0)return ['Добавьте мощность электросети','Увеличьте подачу воды','Увеличьте подачу газа'][i];
 if(c.happy[k]<50)return 'Поднимите настроение дома до 50%';
 if(!migrationLimit(c))return 'Создайте рабочие места';
 return ''
}
function housingStatus(c,k){
 let n=BEDS[s.tiles[k]]-s.families[k].length;
 if(!n)return '🏠 Дом полностью заселён';
 const why=housingProblem(c,k);
 if(why)return 'Пустых мест · '+n+'<br>⏸ '+why;
 return '🧳 Свободно '+n+' · '+(s.speed?'Следующая волна через '+Math.ceil((15-s.time%15)/s.speed)+' с игры':'Снимите паузу для заселения')
}
function arrivals(newHomes=[]){
 let c=city,room=migrationLimit(c),growth=2+Math.floor(c.pop/40),moved=0;
 const candidates=newHomes.length?newHomes:c.homes.slice().sort((a,b)=>s.families[a].length/BEDS[s.tiles[a]]-s.families[b].length/BEDS[s.tiles[b]]);
 for(let k of candidates){
  const f=s.families[k],max=BEDS[s.tiles[k]];
  if(!f||f.length>=max||housingProblem(c,k))continue;
  while(s.lost.length&&f.length<max){f.push(s.lost.pop());moved++}
  let n=Math.min(room,growth,max-f.length,c.near(k,10)?4:2);
  room-=n;growth-=n;
  while(n-->0)f.push(s.next++);
  if(!s.lost.length&&(!room||!growth))break
 }
 if(moved||room<migrationLimit(c)){
  evaluate();
  UNLOCK.forEach((n,t)=>{if(n>s.peak&&n<=city.pop)report('Доступно • '+TITLES[t])});
  s.peak=Math.max(s.peak,city.pop);
  notice(city.pop>c.pop?'🧳 Новые жители +'+(city.pop-c.pop):'🏠 Получили жильё · '+moved);
  stats();return true
 }
 if(newHomes.length)notice(housingProblem(c,newHomes[0])||'Дом готов');
 return false
}
// Advance only construction and extraction. Split at completions so a new
// mine never produces before opening, even after a long absence.
function advanceWork(seconds){
 let changed=false;
 if(s.order&&(s.remaining-=seconds)<=0){
  s[s.order]+=6;s.order=null;s.remaining=0;changed=true
 }
 while(seconds>0){
  let step=seconds;
  for(let k in s.sites)step=Math.min(step,Math.max(0,s.sites[k]));
  for(let [type,rate] of [['wood',city.timber],['stone',city.rock]]){
   const carry=type+'Progress';
   let amount=(Number.isFinite(s[carry])?s[carry]:0)+rate*step;
   const units=Math.floor((amount+1e-8)/MONTH);
   s[type]+=units;s[carry]=Math.max(0,amount-units*MONTH)
  }
  seconds-=step;
  let finished=false;
  for(let k in s.sites)if((s.sites[k]-=step)<=0){
   delete s.sites[k];report('Готово • '+TITLES[s.tiles[k]]);finished=true
  }
  if(finished){evaluate();changed=true}
 }
 return changed
}
function settleAbsence(){
 const now=Date.now(),elapsed=Number.isFinite(s.savedAt)?Math.max(0,now-s.savedAt)/1000:0;
 const before=Object.keys(s.sites).length,w=s.wood,r=s.stone;
 advanceWork(elapsed);
 const done=before-Object.keys(s.sites).length,parts=[];
 if(done)parts.push('Построено '+done);
 if(s.wood>w)parts.push('🪵 +'+(s.wood-w));
 if(s.stone>r)parts.push('🪨 +'+(s.stone-r));
 const message=parts.length?'За время отсутствия · '+parts.join(' · '):'';
 if(message)report(message);
 save();return message
}
function tick(delta){
 let old=s.time;s.time+=delta;
 const opening=Object.keys(s.sites).filter(k=>BEDS[s.tiles[k]]&&s.sites[k]<=delta);
 let order=s.order,changed=advanceWork(delta);
 if(order&&!s.order)notice(order==='wood'?'На склад доставлено 🪵 6':'На склад доставлено 🪨 6');
 if(Math.floor(old/MONTH)!==Math.floor(s.time/MONTH)){month();changed=true}
 if(opening.length||Math.floor(old/15)!==Math.floor(s.time/15))changed=arrivals(opening)||changed;
 if(changed||Math.floor(old/3)!==Math.floor(s.time/3))save()
}
// Cache connected paths until the road network or available destinations change.
let paths=new Map(),plans=new Map(),layout='';
function refreshRoutes(){
 const next=city.active.map(k=>k+':'+s.tiles[k]).join(';');
 if(next!==layout){layout=next;paths.clear();plans.clear()}
}
function route(a,b){
 const key=a+'>'+b;
 if(paths.has(key))return paths.get(key);
 const queue=adj(a).filter(k=>city.net.has(k)),ends=adj(b);
 const parent=new Map(queue.map(k=>[k,null]));
 let path=[];
 for(let k of queue){
  if(ends.includes(k)){
   for(let q=k;q;q=parent.get(q))path.push(xy(q));
   path.reverse();break
  }
  for(let q of adj(k))if(city.net.has(q)&&!parent.has(q)){
   parent.set(q,k);queue.push(q)
  }
 }
 paths.set(key,path);return path
}
function itinerary(id,home){
 let job=s.contracts[id],plan=plans.get(id);
 if(plan&&plan.home===home&&plan.job===job)return plan;
 let visits=city.outings,stops=[home];
 if(job&&route(home,job).length)stops.push(job);
 for(let i=0;i<visits.length;i++){
  let k=visits[(id*7+i)%visits.length];
  if(k!==job&&k!==home&&route(home,k).length){stops.push(k);break}
 }
 stops.push(home);
 let legs=[],duration=0,car=id%3===0;
 for(let i=1;i<stops.length;i++){
  let from=stops[i-1],to=stops[i];
  if(from===to)continue;
  const road=route(from,to);
  if(!road.length)continue;
  let points=[xy(from),...road,xy(to)];
  let travel=(points.length-1)*(car ? .46 : 1.24);
  let wait=to===job?5:to===home?3:2;
  legs.push({from,to,points,travel,start:duration});
  duration+=travel+wait
 }
 plan={home,job,legs,duration,car};plans.set(id,plan);return plan
}
function journey(id,home){
 let {legs,duration,car}=itinerary(id,home);
 let time=(s.time+id*3.71)%duration;
 for(let i=legs.length-1;i>=0;i--){
  let {points,start,travel,to}=legs[i];
  if(time<start)continue;
  if(time>=start+travel)return {at:to};
  let pos=(time-start)/travel*(points.length-1),j=Math.floor(pos),f=pos-j;
  let [x,y]=points[j],[a,b]=points[j+1];
  let dx=a-x,dy=b-y;
  return {at:'street',x:x+dx*f,y:y+dy*f,dx,dy,drive:car&&j>0&&j<points.length-2}
 }
 return {at:home}
}
function locationOf(id,home){return journey(id,home).at}
evaluate();
