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
  teams.forEach((t,side)=>populateCreeps(t,j,r.i+1,side,teams[1-side]))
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
const laneNames=[...matches.map(m=>m[0]),'All']
const allIndex=worksheets.length
const allRows=worksheets[0].map(({i,start,end})=>{
 const parts=worksheets.map(rows=>rows[i])
 const teams=[0,1].map(j=>{
  const groups=parts.map(r=>r.teams[j])
  const team={groups,heroes:groups.flatMap(t=>t.heroes),units:groups.flatMap(t=>t.units)}
  for(const k of ['gold','xp','share','supportGold'])team[k]=total(groups,t=>t[k])
  return team
 })
 const events=parts.flatMap(r=>r.events).sort((a,b)=>a.time.localeCompare(b.time))
 return {i,start,end,teams,events,parts,diff:teams[0].gold-teams[1].gold,
  balance:total(parts,r=>r.balance),xpBalance:total(parts,r=>r.xpBalance)}
})
const timelines=[...worksheets,allRows]
let layout='overview'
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
 const [key,color,scope]=location.hash.slice(1).split('-')
 const next='duel5'
 const nextMode=Object.hasOwn(modes,key)?key:'overview'
 const target=laneNames.findIndex(name=>name.toLowerCase()===scope)
 const nextLane=target<0?0:target
 const changedLane=nextLane!==lane
 lane=nextLane
 const suffix='-'+laneNames[lane].toLowerCase()
 document.body.dataset.lane=laneNames[lane]
 const recolor=variant&&nextMode===layout&&!changedLane
 layout=nextMode
 document.body.dataset.mode=layout
 const theme=Object.hasOwn(duelColors,color)?color:'navy'
 variant=next
 view='mirror'
 document.body.dataset.variant=variant?'duel':''
 document.body.dataset.version=variant
 document.body.dataset.theme=theme
 document.body.dataset.view=view
 const palette=duelColors[theme]
 palette.split(' ').forEach((color,i)=>document.body.style.setProperty('--'+['bg','paper','ink','accent','r','d'][i],'#'+color))
 palettes.innerHTML=Object.keys(duelColors).map(name=>`<option value="${name}" ${theme===name?'selected':''}>${name}</option>`).join('')
 palettes.onchange=()=>{location.hash=layout+'-'+palettes.value+suffix}
 $('nav').innerHTML=Object.entries(modes).map(([id,[title]])=>`<a href="#${id}-${theme}${suffix}" ${id===layout?'aria-current="page"':''}>${title}</a>`).join('')
 if(recolor)return
 $('h1').textContent='Timeline'
 $('#subtitle').textContent=(lane===allIndex?'All three lanes combined · ':'')+modes[layout][1]
 $('#legend').innerHTML=Object.keys(icons).map(name=>`<span>${unitIcon(name)}${name}</span>`).join('')+'<small>× Denied　 – Unclaimed</small>'
 if(layout==='overview')$('#legend small').innerHTML='– Unclaimed　<span class="deny-key">× Denied</span>　∅ Outside XP range'
 document.title=modes[layout][0]+' · Timeline'
 const previous=currentWave
 render()
 if(changedLane) $('.scroll').scrollTop=0
 else if(previous>=0)showLead(previous)
}
const collapsed=timelines.map(rows=>new Set(rows.map(r=>r.i)))
function chevron(open,bulk=false){
 const path=bulk?'M4 5l6 5 6-5M4 11l6 5 6-5':'M4 7l6 6 6-6'
 return `<svg class="chevron" aria-hidden="true" viewBox="0 0 20 20" style="transform:rotate(${open?180:0}deg)"><path d="${path}"/></svg>`
}
function waveTone(r){
 return r.i%2?'even':'odd'
}
const inventories=worksheets.map(inventoryHistory)
inventories.push(allRows.map(({i})=>[0,1].map(j=>inventories.flatMap(history=>history[i][j]))))
const teamLeads=allRows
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
 const rows=timelines[lane]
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
 const teamBlock=grouped?`<div class="backdrop-trends">
  ${teamMetric(i,'Gold','balance')}${teamMetric(i,'XP','xpBalance')}</div>`:''
 const [radiant,dire]=inventories[lane][i]
 running.innerHTML='<div class="lane-summary">'+teamBlock+inventoryPanel(radiant,"left")+`<div class="balance"><div class="balance-title"><b class="r">Radiant</b><time>${row.end}</time><b class="direText">Dire</b></div>
  ${metric('Gold','balance')}${metric('XP','xpBalance')}</div>`+inventoryPanel(dire,'right')+'</div>'
}
const scroller=$('.scroll')
function followScroll(){
 if(!hasSummary())return
 const top=$('thead').getBoundingClientRect().bottom
 const height=scroller.getBoundingClientRect().bottom-top
 const fraction=scroller.scrollTop/Math.max(1,scroller.scrollHeight-scroller.clientHeight)
 const cursor=top+height*Math.min(1,fraction)
 const rows=scroller.querySelectorAll('tr[data-i]')
 const row=Array.from(rows).reverse().find(tr=>tr.getBoundingClientRect().top<=cursor)||rows[0]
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
 if(set.size===timelines[lane].length)set.clear()
 else timelines[lane].forEach(r=>set.add(r.i))
 render()
 $('.scroll').scrollTop=0
}
function render(){
 const rows=timelines[lane]
 $('#tabs').innerHTML=laneNames.map((name,i)=>`<button data-lane="${i}" aria-pressed="${i===lane}">${name}</button>`).join('')
 const set=collapsed[lane]
 const anyOpen=set.size<rows.length
 $('#fold').innerHTML=chevron(anyOpen,true)+(anyOpen?' Collapse all':' Expand all')
 $('thead').innerHTML='<tr><th>Wave</th><th>Radiant</th><th>Highlights</th><th>Dire</th></tr>'
 $('tbody').innerHTML=rows.map(r=>waveRow(r,!set.has(r.i))).join('')
 currentWave=-1
 running.hidden=!hasSummary()
 if(!running.hidden)showLead(0)
}
$('tbody').onclick=e=>{
 const tr=e.target.closest('tr[data-i]')
 if(!tr)return
 const i=Number(tr.dataset.i)
 const y=tr.getBoundingClientRect().top
 if(view==='mirror'){
  const set=collapsed[lane]
  if(set.has(i))set.delete(i)
  else set.add(i)
 }else chosen=chosen===i&&view!=='compact'?-1:i
 render()
 scroller.scrollTop+=$(`tr[data-i="${i}"]`).getBoundingClientRect().top-y
 showLead(i)
 const newRow=$(`tr[data-i="${i}"]`)
 if(!collapsed[lane].has(i)){
  const remaining=newRow.nextElementSibling.getBoundingClientRect().bottom-scroller.getBoundingClientRect().bottom
  scroller.scrollTop+=Math.max(0,Math.min(remaining,newRow.getBoundingClientRect().top-$('thead').getBoundingClientRect().bottom))
 }
 if(e.detail===0)$(`tr[data-i="${i}"] button`).focus()
}
$('#tabs').onclick=e=>{
 if(!e.target.matches('button'))return
 location.hash=[layout,palettes.value,laneNames[Number(e.target.dataset.lane)].toLowerCase()].join('-')
}
window.onhashchange=changeDesign
changeDesign()
