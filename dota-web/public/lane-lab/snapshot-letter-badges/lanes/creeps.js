// Mock payouts, not patch-specific rules. Wave numbers start at one.
const camps=[
 {3:[1,1,'Kobold'],5:[1,1,'Hill Troll','Kobold'],9:[0,1,'Satyr','Satyr'],10:[0,0,'Centaur'],16:[0,0,'Satyr'],20:[1,0,'Centaur','Satyr'],23:[0,1,'Satyr']},
 {6:[1,0,'Satyr'],10:[0,0,'Centaur'],15:[0,0,'Hill Troll','Kobold'],18:[1,0,'Satyr'],22:[1,0,'Centaur']},
 {7:[0,1,'Kobold','Hill Troll'],8:[0,1,'Kobold'],12:[1,0,'Centaur'],15:[0,0,'Satyr'],19:[1,1,'Hill Troll'],23:[0,1,'Hill Troll','Kobold']}
]
const neutralPayout={Kobold:[13,18],'Hill Troll':[21,30],Satyr:[27,36],Centaur:[49,62]}
const icons={
 Melee:['#a6caff','<path d="m8 7 4 1 14 15-3 3L8 11zM24 7l-4 1L6 23l3 3 15-15z" fill="currentColor"/><path d="m6 17 9 9m2 0 9-9"/>'],
 Ranged:['#71e5ce','<path d="M5 5Q27 6 27 27L5 5Z" fill="currentColor" fill-opacity=".13"/><path d="M5 27 26 6M18 6h8v8M5 21v6h6"/>'],
 Flagbearer:['#ffd37e','<path d="M7 28V4m-3 24h8"/><path d="M8 6q5-4 10 0t9 0l-3 6 3 6q-5 4-10 0t-9 0z" fill="currentColor"/>'],
 Siege:['#f2a07d','<path d="M5 22h22M9 20l7-12 7 12M6 7l21 12M3 5q4 8 10 0H3z"/><circle cx="9" cy="24" r="4" fill="currentColor"/><circle cx="24" cy="24" r="4" fill="currentColor"/><circle cx="8" cy="4" r="2"/>'],
 Neutral:['#caa4ff','<path d="M8 24q0-4 5-8 3-4 6 0 5 4 5 8 0 4-8 1-8 3-8-1Z" fill="currentColor"/><g fill="currentColor"><ellipse cx="5" cy="14" rx="2" ry="3"/><ellipse cx="12" cy="8" rx="2" ry="4"/><ellipse cx="21" cy="8" rx="2" ry="4"/><ellipse cx="27" cy="14" rx="2" ry="3"/></g>']
}
function unitIcon(type){
 const [color,path]=icons[type]
 return `<svg aria-hidden="true" style="color:${color}" viewBox="0 0 32 32" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="none">${path}</svg>`
}
function populateCreeps(team,laneIndex,wave,side,enemy){
 let pooled=0
 team.units=[...team.code].map((result,index)=>{
  const flag=index===2&&wave>=6&&wave%2===0
  const type=flag?'Flagbearer':['Melee','Melee','Melee','Ranged','Siege'][index]
  const bounty=[38,38,38,48,68][index]
  const xp=team.xp?Math.floor([57,57,57,69,88][index]*(result==='d' ? 0.5 : 1)):0
  const share=team.share?Math.floor((pooled+xp)/2)-Math.floor(pooled/2):0
  pooled+=xp
  const gold='cs'.includes(result)?bounty:0
  const bonus=flag&&gold?20:0
  team.gold+=bonus
  if(result==='s')team.supportGold+=bonus
  return {type,name:type,result,gold:gold+bonus,bounty:bounty+(flag?20:0),xp,share}
 })
 const camp=camps[laneIndex][wave]
 if(camp&&camp[0]===side){
  const [,role,...names]=camp
  for(const name of names){
   const [gold,xp]=neutralPayout[name]
   team.units.push({name,type:'Neutral',result:role?'s':'c',gold,bounty:gold,xp,share:role?xp:0})
   team.gold+=gold
   team.xp+=xp
   team.cs++
   if(role){team.supportGold+=gold;team.share+=xp}
  }
 }
 team.units.forEach((u,index)=>{
  // Stable mock death times within the wave, independent of display order.
  u.death=clock((wave-1)*30+2+index*4+(wave+side+laneIndex)%4)
  u.outcome=u.result==='d'?'denied':u.result!=='m'?'hit':u.xp?'miss':'away'
  u.killer=({c:team.heroes[0],s:team.heroes[1],m:'Unclaimed',d:enemy.heroes[0]+' deny'})[u.result]
  u.payout=team.heroes.map((name,j)=>name+' +'+(j?u.share:u.xp-u.share)+' XP').join(' · ')
  u.description=`Died at ${u.death} · ${u.name}${u.type==='Neutral'?' · Neutral':''} · ${u.killer}${u.outcome==='away'?' · Outside XP range':''}\n+${u.gold} gold · +${u.xp} XP\n${u.payout}`
 })
}
const priority={hit:0,denied:1,miss:2,away:3}
function orderedUnits(team){
 if(layout!=='overview')return team.units
 return [...team.units].sort((a,b)=>priority[a.outcome]-priority[b.outcome])
}
const roleCS=(team,k)=>team.units.filter(u=>u.result===(k?'s':'c')).length
const missed=team=>team.units.reduce((n,u)=>n+u.bounty-u.gold,0)
function creepIcon(u,mode){
 const badge=mode==='overview'&&u.outcome==='away'?'∅':{c:'C',s:'S',d:'×',m:'–'}[u.result]
 const bottom=mode==='rewards'?`<span class="payout"><span class="money">${u.gold}</span><span class="exp">${u.xp}</span></span>`:
  mode==='xp'?`<span class="payout">${u.xp-u.share}·${u.share}</span>`:
  mode==='missed'?`<span class="payout">${u.gold?'✓':'−'+u.bounty}</span>`:''
 return `<span role="img" tabindex="0" data-outcome="${u.outcome}" class="unit result-${u.result}" aria-label="${u.description}"><span class="token">${unitIcon(u.type)}<b>${badge}</b></span>${bottom}</span>`
}
function adviceFor(r){
 if(r.tip)return r.tip
 const options=r.teams.map((t,j)=>({t,j,loss:missed(t)})).sort((a,b)=>b.loss-a.loss)
 const {t,loss}=options[0]
 const target=t.units.filter(u=>!u.gold).sort((a,b)=>b.bounty-a.bounty)[0]
 const name=t.heroes[0]
 if(!t.xp)return name+' · Keep one hero in XP range until the wave clears before committing to the rotation.'
 if(target?.type==='Siege')return name+' · Save a high-damage hit for the siege creep. Let allied creeps bring it into last-hit range.'
 if(target?.type==='Flagbearer')return name+' · Prioritize the flagbearer over a regular melee creep when their health drops together.'
 if(target?.type==='Ranged')return name+' · Reserve a spell for the ranged creep if walking up would expose you to a stun.'
 if(target?.result==='d')return name+' · Draw creep aggro closer to your side so you can contest the next deny.'
 if(loss)return name+' · Stagger melee creep health with an early attack to avoid two last hits landing together.'
 return name+' · Use the gap before the next wave to check the nearest camp or refresh vision.'
}
const modes={
 overview:['Overview','Team and hero gains with large creep icons.'],
 rewards:['Per creep','Under each creep · Gold on the left, XP on the right.'],
 players:['By hero','Last hits grouped by hero. Denies and misses remain on the wave line.'],
 missed:['Lost gold','Gold left on each missed or denied creep.'],
 xp:['XP split','Core · support XP beneath each creep.'],
 sources:['Income sources','Gold split into lane creeps, neutral camps and other events.']
}
function sidePanel(team,j){
 const extra=$('#extra').value
 const heroRows=team.heroes.map((hero,k)=>{
  const cs=roleCS(team,k)
  const gold=k?team.supportGold:team.gold-team.supportGold
  const xp=k?team.share:team.xp-team.share
  const selected=team.units.filter(u=>u.result===(k?'s':'c'))
  const farm=layout==='players'?selected.map(u=>creepIcon(u,layout)).join(''):''
  const fraction=team.xp?xp/team.xp:0
  const meter=layout==='xp'?`<span class="portion"><span style="width:${fraction*100}%"></span></span>`:''
  return `<div class="hero-line">${portrait(hero)}<b>${cs} CS</b><span class="farm">${farm}${meter}</span><span class="money">+${gold} G</span><span class="exp">+${xp} XP</span></div>`
 }).join('')
 const current=orderedUnits(team).filter(u=>layout!=='players'||!u.gold)
 const units=current.map(u=>creepIcon(u,layout)).join('')
 const neutral=total(team.units.filter(u=>u.type==='Neutral'),u=>u.gold)
 const farm=total(team.units,u=>u.gold)
 const values={
  overview:`<b>${team.cs} CS</b><b class="money">+${team.gold} G</b><b class="exp">+${team.xp} XP</b>`,
  rewards:'',
  players:`<small>Denied / missed</small> ${units||'—'}`,
  missed:`<span class="shortfall">${missed(team)} G missed</span>`,
  xp:`<span class="exp">${team.share?'Shared':team.xp?'Solo':'No XP'}<br>+${team.xp} XP</span>`,
  sources:`<span class="sources">Lane <b>${farm-neutral}</b> Camp <b>${neutral}</b> Other <b>${team.gold-farm}</b></span>`
 }
 if(layout==='overview'&&extra!=='default')values.overview=''
 const strip=layout==='players'?'':`<div class="farm">${units}</div>`
 return `<td class="wave-side side-${j}"><div class="wave-main">${strip}<div class="values">${values[layout]}</div></div>${heroRows}</td>`
}
function breakdown(team){
 const [core,support]=team.heroes
 const header=`<div class="reward-grid heading"><span>Unit</span><span>Last hit</span><span>Gold</span><span>${core} XP</span><span>${support?support+' XP':'—'}</span></div>`
 const lines=orderedUnits(team).map(u=>`<div class="reward-grid"><span>${unitIcon(u.type)}${u.name}</span><span>${u.killer}</span><span class="money">${u.gold}</span><span class="exp">${u.xp-u.share}</span><span class="exp">${support?u.share:'—'}</span></div>`).join('')
 const farm=total(team.units,u=>u.gold),xp=total(team.units,u=>u.xp),share=total(team.units,u=>u.share)
 const extra=`<div class="reward-grid other"><span>Other events</span><span>—</span><span>${team.gold-farm}</span><span>${team.xp-xp-(team.share-share)}</span><span>${support?team.share-share:'—'}</span></div>`
 return `<section class="rewards-panel">${header}${lines}${extra}</section>`
}
function detail(r){
 return `<tr class="expanded ${waveTone(r)}" data-tip="${r.i}"><td></td><td>${breakdown(r.teams[0])}</td>
 <td class="coach"><div class="coach-inner"><strong>◆ Try instead</strong><p>${adviceFor(r)}</p><small>Wave difference</small><div>${fmt(r.diff)} G　${fmt(delta(r,'xp'))} XP</div></div></td>
 <td>${breakdown(r.teams[1])}</td></tr>`
}
function contextNumbers(r){
 const option=$('#extra').value
 if(option==='delta')return `<div class="context">Δ ${fmt(r.diff)} G · ${fmt(delta(r,'xp'))} XP</div>`
 if(option==='totals')return `<div class="context">${r.teams.map((t,j)=>`<span class="${j?'direText':'r'}">${t.gold} G · ${t.xp} XP</span>`).join('')}</div>`
 return ''
}
function waveRow(r,active){
 return `<tr data-i="${r.i}" class="${waveTone(r)}"><td><button aria-expanded="${active}" aria-label="${active?'Collapse':'Expand'} wave ${r.i+1}">${chevron(active)} ${r.start}</button></td>
 ${sidePanel(r.teams[0],0)}<td class="highlight">${eventCell(r)}${contextNumbers(r)}</td>${sidePanel(r.teams[1],1)}</tr>${active?detail(r):''}`
}
