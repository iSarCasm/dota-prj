// Palette order: page, surface, text, accent, Radiant, Dire.
const designs=[
 ['mirror','Mirror','Wave gains on each side. Total shows the running lead from Radiant’s perspective (+ Radiant, − Dire).','0c1422 142236 e7eefb 8ebcff 61e3bc ff9993','C core · S support · D enemy deny · M unclaimed · 3 melee, ranged, then siege'],
 ['farm','Farm audit','Which creep was missed, and how much gold was left on the wave?','191610 282319 fff2d8 f7bf65 84e1b0 ff9988','C core · S support · D enemy deny · M unclaimed · Lost gold includes denies'],
 ['xp','XP ladder','Follow each hero’s cumulative lane XP and see who shared each wave.','1b142b 281f3f f3edff c6a4ff 79e6d8 ffa6ce','Bars show cumulative XP · Filled dots count heroes receiving XP'],
 ['trade','Farm heatmap','Compare last hits, gold and XP gained each interval.','131517 202427 f4f6fa ffd66b 73e0cd ffa781','Green = last hits · Gold = income · Violet = XP'],
 ['courier','Event log','Review rune and lotus pickups, wards, camps, deaths and courier kills.','091c20 122e33 e7fcf9 66e6e1 80e9ac ff9baf','Only intervals with highlights · Pairs show Radiant / Dire'],
 ['support','Support desk','Check vision and camp timings against farm before and after each play.','0b211c 123129 e3f6e9 bce588 87e9c4 ffa891','CS pairs show Radiant / Dire · XP difference is for the current interval'],
 ['map','Farm race','Compare running last hits, gold and XP in the selected lane.','172332 213246 f3f8ff f5c675 6ce7b7 ffa499','Cumulative totals at the end of each interval · Δ is Radiant minus Dire'],
 ['momentum','Momentum','Trace the running gold lead and isolate changes of leader.','121213 1e1e1f f8f4eb f7cb67 79dbbd ff9982','Left = Dire · Right = Radiant · ↔ marks a change of leader'],
 ['coach','Coach review','Compare the intervals around each decision and review an alternative.','20161b 32222a fff1eb ffa383 8ce5ce ff94b3','Gold differences for three consecutive intervals · XP difference at the decision'],
 ['compact','Compact grid','Scan every interval and select one for a full breakdown.','0b0b0c 19191b f5f5f6 ffffff 7ee5bc ff929d','Pairs show Radiant / Dire · Select a time to inspect']
]
const $=selector=>document.querySelector(selector)
const delta=(r,key)=>r.teams[0][key]-r.teams[1][key]
const fmt=n=>`<b class="${n>0?'r':n<0?'direText':''}">${signed(n)}</b>`
const pair=(r,key)=>r?r.teams.map(t=>t[key]).join(' / '):'—'
const gold=r=>r?fmt(r.diff):'—'
const portrait=h=>`<img class="portrait" src="../../lanes/${h}.png" alt="${h}" title="${h}">`
const iconEvent=r=>`<span class="event"><time>${r.time}</time>${sequence(r)}${r.tip?'<span class="flag">◆</span>':''}</span>`
const loss=t=>[...t.code].reduce((sum,c,k)=>sum+('md'.includes(c)?[38,38,38,48,68][k]:0),0)
const bar=(n,max,center=false)=>`<span class="track ${center?'center':''}"><b style="width:${Math.abs(n)/(max||1)*(center?50:100)}%;${n<0?'right':'left'}:${center?50:0}%"></b></span>`
const total=(list,fn)=>list.reduce((sum,r)=>sum+fn(r),0)
// Additional pickup awards are illustrative, credited locally to the collecting hero.
const pickups=[
 [['00:04','Rubick','Bounty',0],['03:10','Oracle','Lotus',1],['06:08','Rubick','Lotus',0],['09:12','Luna','Lotus',1]],
 [['00:07','Lina','Bounty',0],['03:16','Puck','Bounty',1],['09:25','Lina','Bounty',0]],
 [['00:05','Lion','Bounty',0],['03:05','Slark','Lotus',0],['06:11','Mirana','Lotus',1],['09:04','Slark','Lotus',0]]
]
const worksheets=lanes.map((rows,j)=>{
 let balance=0,xpBalance=0,csBalance=0
 return rows.map(r=>{
  const events=[]
  const teams=r.teams.map(t=>{
   const supportGold=[...t.code].reduce((sum,c,k)=>sum+(c==='s'?[38,38,38,48,68][k]:0),0)
   return {...t,supportGold}
  })
  if(r.type==='Courier')teams.find(t=>t.heroes.includes(r.icons.split(' ')[0])).supportGold+=70
  {
   const type=r.icons.includes('Wisdom')?'Wisdom':r.icons.includes(':rune')?'Rune':r.type
   events.push({...r,type})
   if(type==='Wisdom'){
    const recipient=teams.find(t=>t.heroes.includes(r.icons.split(' ')[0]))
    events[0].text+=' +280 XP.'
    recipient.xp+=280
    recipient.share+=280
   }
  }
  for(const [time,hero,type,side] of pickups[j]){
   if(time<r.start||time>=r.end)continue
   const bounty=type==='Bounty'
   if(bounty){
    teams[side].gold+=40
    if(teams[side].heroes[1]===hero)teams[side].supportGold+=40
   }
   events.push({time,type,icons:hero+(bounty?' Bottle_(Bounty):rune':' Healing_Lotus:place'),text:hero+' collects a '+(bounty?'Bounty Rune (+40 gold).':'Healing Lotus.')})
  }
  events.sort((a,b)=>a.time.localeCompare(b.time))
  const diff=teams[0].gold-teams[1].gold
  balance+=diff
  xpBalance+=teams[0].xp-teams[1].xp
  csBalance+=teams[0].cs-teams[1].cs
  return {...r,events,teams,diff,balance,xpBalance,csBalance}
 })
})
function eventCell(r,filter){
 const events=filter?r.events.filter(filter):r.events
 return events.length?'<div class="highlights">'+events.map(iconEvent).join('')+'</div>':!filter&&r.tip?'<span class="flag">◆</span>':'·'
}
const layouts=[['graph','Graph · Base'],['top','Graph · Top'],['background','Graph · Background'],['line','Text line'],['dots','Dot markers']]
const layout='graph'
const duelColors={
 spruce:'061111 0d2020 e1efea 80c6b9 72e3b2 ff9e98',
 sage:'111713 202b24 e4ede4 b3c9ae 94e7ba ffa69e',
 moss:'0c1409 192713 e8f1de a3d483 81e8ba ffa797',
 jade:'031610 092b21 ddf5eb 61d5ad 84efb9 ffaba0',
 olive:'15150d 262819 efefdd c2cc87 87dfb4 ffab92',
 eucalyptus:'0a1517 142929 e1f2ea 91ccb4 76e4c8 ffa293',
 petrol:'061316 10272c e0f2f4 73ccda 7de6be ffa393',
 oxblood:'160b10 2a151e f7e6e8 e697a5 83dfc6 ffad8a',
 graphite:'0c0d10 191b20 e6e8ed c1c8d4 84debf ff9b91',
 pine:'08130e 13271f e0efe5 9dcd95 75e2b3 ffa699',
 copper:'17100b 271e16 f6e8d8 e9ac76 78dfc9 ffa096',
 indigo:'090d20 151c39 e4e7ff 9bafff 76e3cd ffa6ba',
 plum:'130c17 25172b eee4f1 c998d1 7bdac6 f5a0b1',
 glacier:'09121d 172431 e8f1fa 9ecdec 83e2d2 ffa28f',
 navy:'050b17 0e192e e4ecff 91aafa 66e0c3 ff988d',
 purple:'0d0a14 191325 e1dbe9 a58ac5 71cfba e38fa7'
}
let view,variant,lane=0,chosen=-1
const hasSummary=()=>Boolean(variant&&variant!=='duel')
const palettes=$('#palettes')
const running=$('#running')
function changeDesign(){
 const [key,color]=location.hash.slice(1).split('-')
 const d=designs.find(d=>d[0]===key)||designs[0]
 const next='duel5'
 const recolor=next&&next===variant
 const theme=Object.hasOwn(duelColors,color)?color:'navy'
 variant=next
 view=d[0]
 document.body.dataset.variant=variant?'duel':''
 document.body.dataset.version=variant
 document.body.dataset.theme=theme
 document.body.dataset.view=view
 const palette=variant?duelColors[theme]:d[3]
 palette.split(' ').forEach((color,i)=>document.body.style.setProperty('--'+['bg','paper','ink','accent','r','d'][i],'#'+color))
 palettes.hidden=!variant
 palettes.innerHTML=Object.entries(duelColors).map(([name,colors])=>{
  const [,paper,,accent]=colors.split(' ')
  return `<a href="#timeline-${name}" ${theme===name?'aria-current="true"':''} style="--sample:#${paper};--tint:#${accent}">${name}</a>`
 }).join('')
 $('nav').innerHTML=layouts.map(([id,title])=>`<a href="../timeline-${id}/index.html#timeline-${theme}" ${id===layout?'aria-current="page"':''}>${title}</a>`).join('')
 if(recolor)return
 chosen=-1
 $('h1').textContent='Timeline'
 $('#subtitle').textContent='Scroll or hover over a wave to update the lane and team leads.'
 $('#legend').textContent=d[4]+(variant&&variant!=='duel5'?' · Tick = previous lead · Δ over 30s (+ Radiant, − Dire)':'')
 document.title=$('h1').textContent+' · Lane worksheets'
 render()
 $('.scroll').scrollTop=0
 $('.scroll').scrollLeft=0
}
function teamSummary(rows){
 return rows[0].teams.map((t,j)=>{
  const sum=key=>total(rows,r=>r.teams[j][key])
  return `<div class="duo ${j?'direText':'r'}"><b>${t.heroes.map(h=>portrait(h)+h).join('　')}</b><small>12:00　${sum('cs')} CS${view==='mirror'?'':'　'+sum('xp')+' XP　'+sum('gold')+' G'}</small></div>`
 }).join('')
}
function inspect(r){
 return `<div class="mini"><b>${r.start} – ${r.end}</b>${eventCell(r)}</div>`+
 r.teams.map((t,j)=>`<div class="mini">
 <b class="${j?'direText':'r'}">${j?'Dire':'Radiant'}　+${t.gold} G</b>
 <span>${chips(t)}</span>
 ${t.heroes.map((h,k)=>`<span>${portrait(h)}${h}　${t.code.split(k?'s':'c').length-1} CS · ${k?t.supportGold:t.gold-t.supportGold} G · ${k?t.share:t.xp-t.share} XP</span>`).join('')}
 <small>${t.xp} XP · ${loss(t)} missed creep gold</small></div>`).join('')+
 `<div class="mini"><small>Running gold difference</small>${fmt(r.balance)}</div>`+
 (r.tip&&view!=='coach'?`<div class="advice">◆ Try instead　${r.tip}</div>`:'')
}
function headers(rows){
 const heroes=rows[0].teams.map(t=>t.heroes.map(h=>portrait(h)+h))
 return {
 mirror:['Δ Gold','Δ XP','CS','Creeps','Highlights','Creeps','CS','Δ XP','Δ Gold','Δ Gold','Δ XP'],
 farm:['R melee','R ranged','R siege','Lost G','Highlights','D melee','D ranged','D siege','Lost G','Δ CS','Δ gold','Δ XP'],
 xp:[...heroes[0],'Split','Highlights','Split',...heroes[1],'Wave Δ XP','CS','Gold'],
 trade:['R CS','R gold','R XP','Highlights','D XP','D gold','D CS','Δ gold','Δ XP'],
 courier:['Highlights','Radiant','Dire','CS','Gold','XP','Δ gold','Δ XP'],
 support:['Vision','Camps','Pickups','Prior CS','Current CS','Next CS','Δ XP','Δ gold'],
 map:['R CS','R gold','R XP','Highlights','D CS','D gold','D XP','Δ CS','Δ gold','Δ XP'],
 momentum:['CS','R gold','D gold','Δ gold','Running lead','Total Δ','Highlights','Δ XP'],
 coach:['Decision','CS','Prior Δ','Now Δ','Next Δ','Δ XP','Alternative'],
 compact:['Highlights','CS','Gold','XP','Δ gold','Δ XP','Lead']
 }[view]
}
function cells(r,rows){
 const [a,b]=r.teams,i=r.i,prev=rows[i-1],next=rows[i+1]
 const event=view==='coach'&&!r.events.length?iconEvent(r):eventCell(r),past=rows.slice(0,i+1)
 const farm=t=>[chips({code:t.code.slice(0,3)}),chips({code:t.code[3]},3),t.code[4]?chips({code:t.code[4]},4):'·',loss(t)]
 const levels=j=>r.teams[j].heroes.map((h,k)=>{
  const sum=total(past,row=>k?row.teams[j].share:row.teams[j].xp-row.teams[j].share)
  return `<span class="${j?'direText':'r'}">${bar(sum,6200)} ${sum}</span>`
 })
 const split=t=>!t.xp?'—':t.share?'● ●':'●'
 const heat=(n,m,c)=>`<span data-heat="${c}" style="display:block;padding:7px 10px;background:rgba(${c},${Math.min(n/m,1)*.53})">${n}</span>`
 switch(view){
 case 'mirror':return [signed(a.gold),signed(a.xp),a.cs,chips(a),event,chips(b),b.cs,signed(b.xp),signed(b.gold),fmt(r.balance),fmt(r.xpBalance)]
 case 'farm':return [...farm(a),event,...farm(b),fmt(a.cs-b.cs),gold(r),fmt(a.xp-b.xp)]
 case 'xp':return [...levels(0),split(a),event,split(b),...levels(1),fmt(a.xp-b.xp),pair(r,'cs'),pair(r,'gold')]
 case 'trade':{
  const colors=t=>[heat(t.cs,5,'25,155,111'),heat(t.gold,350,'185,129,30'),heat(t.xp,400,'142,94,227')]
  return [...colors(a),event,...colors(b).reverse(),gold(r),fmt(a.xp-b.xp)]
 }
 case 'courier':return [event,chips(a),chips(b),pair(r,'cs'),pair(r,'gold'),pair(r,'xp'),gold(r),fmt(a.xp-b.xp)]
 case 'support':return [...[['Vision','Block'],['Pull','Stack'],['Rune','Bounty','Lotus','Wisdom']].map(g=>eventCell(r,e=>g.includes(e.type))),pair(prev,'cs'),pair(r,'cs'),pair(next,'cs'),fmt(a.xp-b.xp),gold(r)]
 case 'map':{
  const sums=j=>['cs','gold','xp'].map(k=>total(past,row=>row.teams[j][k]))
  const left=sums(0),right=sums(1)
  return [...left,event,...right,...left.map((n,k)=>fmt(n-right[k]))]
 }
 case 'momentum':{
  const old=past.slice(0,-1).reverse().find(x=>x.balance)
  const turn=old&&old.balance*r.balance<0
  return [pair(r,'cs'),a.gold,b.gold,gold(r),`<span class="${r.balance<0?'direText':'r'}">${bar(r.balance,Math.max(...rows.map(x=>Math.abs(x.balance))),true)}</span>`,(turn?'↔ ':'')+fmt(r.balance),event,fmt(a.xp-b.xp)]
 }
 case 'coach':return [event,pair(r,'cs'),gold(prev),gold(r),gold(next),fmt(a.xp-b.xp),r.tip]
 case 'compact':return [event,pair(r,'cs'),pair(r,'gold'),pair(r,'xp'),gold(r),fmt(a.xp-b.xp),fmt(r.balance)]
 }
}
const collapsed=worksheets.map(()=>new Set())
function chevron(open,bulk=false){
 const path=bulk?'M4 5l6 5 6-5M4 11l6 5 6-5':'M4 7l6 6 6-6'
 return `<svg class="chevron" aria-hidden="true" viewBox="0 0 20 20" style="transform:rotate(${open?180:0}deg)"><path d="${path}"/></svg>`
}
function waveTone(r){
 return r.i%2?'even':'odd'
}
function heroLine(team,k){
 const hero=team.heroes[k]
 const cs=team.code.split(k?'s':'c').length-1
 const gold=k?team.supportGold:team.gold-team.supportGold
 const xp=k?team.share:team.xp-team.share
 return `<span class="player">${portrait(hero)}<b>${cs} CS</b> <span class="money">${signed(gold)} G</span> <span class="exp">${signed(xp)} XP</span></span>`
}
function changeLabel(change){
 return `<small class="wave-delta ${change>0?'r':change<0?'direText':''}">Δ${signed(change)}</small>`
}
function markedBar(value,limit,previous){
 // The track is mirrored so Radiant grows toward the left.
 const position=50+50*previous/(limit||1)
 return `<span class="marked-bar">${bar(value,limit,true)}<span class="prior-lead" style="right:${position}%"></span></span>`
}
function waveVisual(value,previous,visual){
 const change=value-previous
 return `<span class="wave-visual ${value<0?'direText':'r'}">
  <span>${change>=0?changeLabel(change):''}</span>${visual}<span>${change<0?changeLabel(change):''}</span>
 </span>`
}
function leadBar(value,limit,previous){
 const change=value-previous
 return `<span class="lead-line ${value<0?'direText':'r'}" title="Previous lead ${signed(previous)} · 30s change ${signed(change)}">${markedBar(value,limit,previous)}${signed(value)}${changeLabel(change)}</span>`
}
function alternativeRow(r,rows,active){
 const floating=hasSummary()
 const limits=['balance','xpBalance'].map(key=>Math.max(...rows.map(x=>Math.abs(x[key]))))
 const sides=r.teams.map((team,j)=>{
  const stats=[`<span>${chips(team)}　${team.cs} CS</span>`,`<span class="money">${signed(team.gold)} G</span>`,`<span class="exp">${signed(team.xp)} XP</span>`]
  const gains=`<div class="gains">${j?stats.reverse().join(''):stats.join('')}</div>`
  const heroes=active?team.heroes.map((_,k)=>heroLine(team,k)).join(''):''
  return `<td class="side side-${j}">${gains}<div class="players">${heroes}</div></td>`
 })
 const events=r.events.length||r.tip?eventCell(r):''
 const lead=`<div class="meters">${leadBar(r.balance,limits[0],rows[r.i-1]?.balance??0)}${leadBar(r.xpBalance,limits[1],rows[r.i-1]?.xpBalance??0)}</div>`
 const fields=`${sides[0]}<td>${floating?'':lead}${events}</td>${sides[1]}`
 const tip=active&&r.tip?`<tr data-tip="${r.i}" class="hero-row ${waveTone(r)}"><td></td><td colspan="3" class="advice">◆ Try instead　${r.tip}</td></tr>`:''
 return `<tr data-i="${r.i}" class="${waveTone(r)}"><td><button aria-expanded="${active}">${chevron(active)} ${r.start}</button></td>${fields}</tr>${tip}`
}
const inventories=worksheets.map(inventoryHistory)
const teamLeads=worksheets[0].map((_,i)=>({
 balance:total(worksheets,rows=>rows[i].balance),
 xpBalance:total(worksheets,rows=>rows[i].xpBalance)
}))
function teamTrend(i,key,max){
 const y=n=>12-10*n/(max||1)
 const points=teamLeads.slice(0,i+1).map((row,k)=>[100*(k+1)/teamLeads.length,y(row[key])])
 const [x,end]=points.at(-1)
 const path='M0 12 L'+points.map(p=>p.join(' ')).join(' ')
 return `<svg class="spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
  <defs><clipPath id="up-${key}"><rect width="100" height="12"/></clipPath></defs>
  <path d="M0 12H100" stroke="var(--soft)" stroke-dasharray="2 2"/>
  <path d="${path}" stroke="var(--d)"/>
  <path d="${path}" stroke="var(--r)" clip-path="url(#up-${key})"/>
  <path d="M${x} ${end-2}v4" stroke="var(--ink)" stroke-width="3"/>
 </svg>`
}
function teamMetric(i,label,key){
 if(!['duel3','duel4','duel5'].includes(variant))return ''
 const n=teamLeads[i][key]
 const max=Math.max(...teamLeads.map(r=>Math.abs(r[key])))
 const lead=n===0?'Even':(n>0?'Radiant':'Dire')+' +'+Math.abs(n)
 const previous=teamLeads[i-1]?.[key]??0
 const description='All lanes · '+label+' · '+lead+(variant==='duel5'?'':' · 30s change '+signed(n-previous))
 const caption=variant==='duel5'?label:'Team'
 const visual=variant==='duel3'?markedBar(n,max,previous):teamTrend(i,key,max)
 return `<div class="balance-row global-lead" role="img" title="${description}" aria-label="${description}">
  <span>${caption} <b class="r">${n>0?'+'+n:''}</b></span>
  ${variant==='duel5'?visual:waveVisual(n,previous,visual)}
  <span><b class="direText">${n<0?'+'+Math.abs(n):''}</b> ${caption}</span>
 </div>`
}
let currentWave=-1
function showLead(i){
 if(!hasSummary()||currentWave===i)return
 const rows=worksheets[lane]
 const row=rows[i]
 if(currentWave>=0)$(`tr[data-i="${currentWave}"]`)?.classList.remove('current')
 currentWave=i
 $(`tr[data-i="${i}"]`).classList.add('current')
 const grouped=variant==='duel5'
 const metric=(label,key)=>{
  const n=row[key]
  const max=Math.max(...rows.map(r=>Math.abs(r[key])))
  const lead=n===0?'Even':(n>0?'Radiant':'Dire')+' +'+Math.abs(n)
  const previous=rows[i-1]?.[key]??0
  const description=label+' · '+lead+(grouped?'':' · 30s change '+signed(n-previous))
  return `<div class="balance-row" role="img" title="${description}" aria-label="${description}">
   <span>${label} <b class="r">${n>0?'+'+n:''}</b></span>
   ${grouped?`<span class="${n<0?'direText':'r'}">${bar(n,max,true)}</span>`:waveVisual(n,previous,markedBar(n,max,previous))}
   <span><b class="direText">${n<0?'+'+Math.abs(n):''}</b> ${label}</span>
  </div>`+(grouped?'':teamMetric(i,label,key))
 }
 const teamBlock=grouped?`<div class="team-block"><div class="team-divider">All lanes</div>
  ${teamMetric(i,'Gold','balance')}${teamMetric(i,'XP','xpBalance')}</div>`:''
 const [radiant,dire]=inventories[lane][i]
 running.innerHTML=inventoryPanel(radiant,"left")+`<div class="balance"><div class="balance-title"><b class="r">Radiant</b><time>${row.end}</time><b class="direText">Dire</b></div>
  ${metric('Gold','balance')}${metric('XP','xpBalance')}${teamBlock}</div>`+inventoryPanel(dire,'right')
}
const scroller=$('.scroll')
function followScroll(){
 if(!hasSummary())return
 const top=$('thead').getBoundingClientRect().bottom
 const height=scroller.getBoundingClientRect().bottom-top
 const fraction=scroller.scrollTop/Math.max(1,scroller.scrollHeight-scroller.clientHeight)
 const cursor=top+height*Math.min(1,fraction)
 const rows=scroller.querySelectorAll('tr[data-i]')
 const row=Array.from(rows).find(tr=>tr.getBoundingClientRect().bottom>cursor)
 showLead(Number((row||rows[rows.length-1]).dataset.i))
}
function pointAtWave(e){
 const row=e.target.closest('tr[data-i],tr[data-tip]')
 if(row)showLead(Number(row.dataset.i??row.dataset.tip))
}
scroller.addEventListener('scroll',followScroll)
scroller.addEventListener('pointermove',pointAtWave)

scroller.addEventListener('focusin',pointAtWave)
window.addEventListener('resize',followScroll)
$('#fold').onclick=()=>{
 const set=collapsed[lane]
 if(set.size===worksheets[lane].length)set.clear()
 else worksheets[lane].forEach(r=>set.add(r.i))
 render()
 $('.scroll').scrollTop=0
}
function render(){
 const rows=worksheets[lane]
 $('#tabs').innerHTML=matches.map(([name],i)=>`<button data-lane="${i}" aria-pressed="${i===lane}">${name}</button>`).join('')
 $('#teams').innerHTML=hasSummary()?'':teamSummary(rows)
 const mirror=view==='mirror'
 const set=collapsed[lane]
 const anyOpen=set.size<rows.length
 $('#fold').hidden=!mirror
 $('#fold').innerHTML=chevron(anyOpen,true)+(anyOpen?' Collapse all':' Expand all')
 const columns=headers(rows)
 const groups=mirror?'<tr><th>Wave</th><th colspan="4" class="r">Radiant</th><th>Events</th><th colspan="4" class="direText">Dire</th><th colspan="2">Total · R − D</th></tr>':''
 $('thead').innerHTML=groups+'<tr><th>Start</th>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr>'
 if(mirror){
  const titles=variant==='duel'?['Wave','Radiant','Total · Gold / XP','Dire']:['Wave','Radiant','Highlights','Dire']
  $('thead').innerHTML='<tr>'+titles.map(t=>'<th>'+t+'</th>').join('')+'</tr>'
 }
 const shown=rows.filter(r=>{
  if(view==='courier')return r.events.length
  if(view==='support')return r.events.some(e=>!['Courier','Kill'].includes(e.type))
  return view!=='coach'||r.tip
 })
 if(!shown.some(r=>r.i===chosen))chosen=view==='compact'&&shown.length?shown[0].i:-1
 $('aside').innerHTML=view==='compact'&&chosen>=0?'<h2>Interval detail</h2>'+inspect(rows[chosen]):''
 $('tbody').innerHTML=shown.map(r=>{
  const active=mirror?!set.has(r.i):r.i===chosen
  if(mirror)return alternativeRow(r,rows,active)
  const detail=active&&view!=='compact'?`<tr class="inspect"><td colspan="${columns.length+1}">${inspect(r)}</td></tr>`:''
  return `<tr data-i="${r.i}" class="${mirror?waveTone(r):active?'picked':''}"><td><button aria-expanded="${active}">${mirror?chevron(active):active?'−':'+'} ${r.start}</button></td>${cells(r,rows).map(c=>'<td>'+c+'</td>').join('')}</tr>${detail}`
 }).join('')||`<tr><td colspan="${columns.length+1}">No highlights in this lane.</td></tr>`
 currentWave=-1
 running.hidden=!hasSummary()
 if(!running.hidden)showLead(0)
}
$('tbody').onclick=e=>{
 const tr=e.target.closest('tr[data-i]')
 if(!tr)return
 const i=Number(tr.dataset.i)
 if(view==='mirror'){
  const set=collapsed[lane]
  if(set.has(i))set.delete(i)
  else set.add(i)
 }else chosen=chosen===i&&view!=='compact'?-1:i
 render()
 showLead(i)
 if(e.detail===0)$(`tr[data-i="${i}"] button`).focus()
}
$('#tabs').onclick=e=>{
 if(!e.target.matches('button'))return
 lane=Number(e.target.dataset.lane)
 chosen=-1
 render()
 $('.scroll').scrollTop=0
}

window.onhashchange=changeDesign
changeDesign()
