// Palette order: page, surface, text, accent, Radiant, Dire.
const designs=[
 ['mirror','Mirror','Wave gains on each side. Total shows the running lead from Radiant’s perspective (+ Radiant, − Dire).','0c1422 142236 e7eefb 8ebcff 61e3bc ff9993'],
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
  const teams=r.teams.map(t=>({...t}))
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
   events.push({time,type,icons:hero+(bounty?' Bottle_(Bounty):rune':' Healing_Lotus:place'),text:hero+' collects a '+(bounty?'Bounty Rune (+40 gold).':'Healing Lotus.')})
  }
  for(const team of teams){
   team.sources=gainSources(team,events)
   const gold=Object.values(team.sources.gold)
   team.supportGold=total(gold,pair=>pair[1])
   team.gold=total(gold,pair=>pair[0]+pair[1])
   addNetWorth(team,r)
  }
  events.sort((a,b)=>a.time.localeCompare(b.time))
  const diff=teams[0].nw-teams[1].nw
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
const layouts=[['compact-plain','Vertical'],['horizontal','Horizontal']]
const layout='horizontal'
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
 $('#subtitle').textContent='Scroll sideways through 30-second intervals · Select a wave for coaching.'
 document.title=$('h1').textContent+' · Lane worksheets'
 render()
 $('.scroll').scrollTop=0
 $('.scroll').scrollLeft=0
}
const collapsed=worksheets.map(rows=>new Set(rows.map(r=>r.i)))
function chevron(open){
 const path= 'M4 7l6 6 6-6'
 return `<svg class="chevron" aria-hidden="true" viewBox="0 0 20 20" style="transform:rotate(${open?90:-90}deg)"><path d="${path}"/></svg>`
}
function waveTone(r){
 return r.i%2?'even':'odd'
}
function heroLine(team,k,active){
 const hero=team.heroes[k]
 const cs=team.code.split(k?'s':'c').length-1
 const summary=`${portrait(hero)}<b>${cs} CS</b>`
 if(!active)return `<span class="player">${summary}</span>`
 return `<span class="player">${summary} ${gain(team,'nw',k)} ${gain(team,'xp',k)}</span>`
}
const inventories=worksheets.map(inventoryHistory)
const teamLeads=worksheets[0].map((_,i)=>({
 balance:total(worksheets,rows=>rows[i].balance),
 xpBalance:total(worksheets,rows=>rows[i].xpBalance)
}))
function teamTrend(i,key,max){
 const y=n=>12-10*n/(max||1)
 const points=teamLeads.slice(0,i+1).map((row,k)=>[100*(k+1)/teamLeads.length,y(row[key])])
 const path='M0 12 L'+points.map(p=>p.join(' ')).join(' ')
 const x=points[i][0]
 return `<svg class="spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <clipPath id="elapsed-${key}"><rect width="${x}" height="24"/></clipPath>
   <linearGradient id="sides-${key}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="24">
    <stop offset="50%" stop-color="var(--r)"/><stop offset="50%" stop-color="var(--d)"/>
   </linearGradient>
  </defs>
  <g stroke="url(#sides-${key})">
   <g clip-path="url(#elapsed-${key})">
    <path d="${path} L${x} 12 Z" stroke="none" fill="url(#sides-${key})" opacity=".0275"/>
    <path d="${path}" opacity=".075"/>
   </g>
  </g>
 </svg>`
}
function teamMetric(i,label,key){
 if(!['duel3','duel4','duel5'].includes(variant))return ''
 const n=teamLeads[i][key]
 const max=Math.max(...teamLeads.map(r=>Math.abs(r[key])))
 const lead=n===0?'Even':(n>0?'Radiant':'Dire')+' +'+Math.abs(n)
 return `<div role="img" aria-label="All lanes · ${label} · ${lead}">${teamTrend(i,key,max)}</div>`
}
let currentWave=-1
function showLead(i){
 if(!hasSummary()||currentWave===i)return
 const rows=worksheets[lane]
 const row=rows[i]
 if(currentWave>=0)$(`article[data-i="${currentWave}"]`)?.classList.remove('current')
 currentWave=i
 $(`article[data-i="${i}"]`).classList.add('current')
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
 const teamBlock=grouped?`<div class="backdrop-trends">
  ${teamMetric(i,'Gold','balance')}${teamMetric(i,'XP','xpBalance')}</div>`:''
 const [radiant,dire]=inventories[lane][i]
 running.innerHTML='<div class="lane-summary">'+teamBlock+inventoryPanel(radiant,"left")+`<div class="balance"><div class="balance-title"><b class="r">Radiant</b><time>${row.end}</time><b class="direText">Dire</b></div>
  ${metric('Gold','balance')}${metric('XP','xpBalance')}</div>`+inventoryPanel(dire,'right')+'</div>'
}
const scroller=$('.scroll')
function wave(r){
 const open=!collapsed[lane].has(r.i)
 const showGains=open||document.body.classList.contains('hover-details')
 const sides=r.teams.map((team,j)=>`<section>
  <div class="gains"><b class="${j?'direText':'r'}">${j?'Dire':'Radiant'}</b>${waveDelta(r.teams,j)}</div>
  <div class="farm">${waveCreeps(team,r.i+1)} <b>${team.cs} CS</b>${showGains?rawGains(team):''}</div>
  ${team.heroes.map((_,k)=>heroLine(team,k,showGains)).join('')}
 </section>`)
 const details=open?`<div class="wave-details">
  <strong>Coaching</strong>
  <div class="advice"><small>${r.time} · ${r.text}</small><p>◆ ${r.tip||laneHints[r.type]}</p></div>
 </div>`:''
 return `<article data-i="${r.i}" class="${waveTone(r)} ${open?'expanded':''}">
  <div class="wave-summary">
   <button aria-expanded="${open}">${r.start} – ${r.end} ${chevron(open)}</button>
   ${sides[0]}<div class="moments">${eventCell(r)}</div>${sides[1]}
  </div>${details}
 </article>`
}
function render(index=0){
 const rows=worksheets[lane]
 $('#tabs').innerHTML=matches.map(([name],i)=>`<button data-lane="${i}" aria-pressed="${i===lane}">${name}</button>`).join('')
 const left=scroller.scrollLeft
 scroller.innerHTML=rows.map(wave).join('')
 scroller.scrollLeft=left
 currentWave=-1
 running.hidden=false
 showLead(index)
}
function point(e){
 const card=e.target.closest('article')
 if(card)showLead(Number(card.dataset.i))
}
scroller.onpointermove=point
scroller.onfocusin=point
scroller.onclick=e=>{
 const card=e.target.closest('article')
 if(!card)return
 const i=Number(card.dataset.i)
 const set=collapsed[lane]
 if(set.has(i))set.delete(i)
 else set.add(i)
 render(i)
 const selected=scroller.children[i]
 if(!e.detail)selected.querySelector('button').focus({preventScroll:true})
 const box=selected.getBoundingClientRect()
 const viewport=scroller.getBoundingClientRect()
 const shift=Math.min(box.left-viewport.left,Math.max(0,box.right-viewport.right))
 if(shift)scroller.scrollLeft+=shift

}
scroller.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
 const max=scroller.scrollWidth-scroller.clientWidth
 const left=scroller.scrollLeft
 if(e.deltaY<0?left<=0:left>=max-0.5)return
 const unit=e.deltaMode===1?16:e.deltaMode===2?scroller.clientWidth:1
 e.preventDefault()
 scroller.scrollLeft=left+e.deltaY*unit
},{passive:false})
scroller.onscroll=()=>{
 const fraction=scroller.scrollLeft/Math.max(1,scroller.scrollWidth-scroller.clientWidth)
 const cursor=scroller.getBoundingClientRect().left+fraction*scroller.clientWidth
 const wave=Array.from(scroller.children).find(el=>el.getBoundingClientRect().right>cursor)
 showLead(Number((wave||scroller.lastElementChild).dataset.i))
}
function step(direction){
 scroller.scrollBy({left:direction*scroller.firstElementChild.offsetWidth})
}
scroller.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 const delta=e.key==='ArrowLeft'?-1:1
 const card=e.target.closest('article')
 if(card)scroller.children[Number(card.dataset.i)+delta]?.querySelector('button').focus()
 else step(delta)
}
$('#tabs').onclick=e=>{
 if(!e.target.matches('button'))return
 lane=Number(e.target.dataset.lane)
 scroller.scrollLeft=0
 render()
}
window.onhashchange=changeDesign
changeDesign()
