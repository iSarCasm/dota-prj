// Source amounts are per hero, in core/support order.
function gainSources(team,events){
 const cs=[0,0],creeps=[0,0,0]
 const awards={Kills:[0,0],Courier:[0,0],Bounty:[0,0]}
 const wisdom=[0,0]
 for(const event of events){
  const hero=team.heroes.indexOf(event.icons.split(' ')[0])
  if(hero<0)continue
  if(event.type==='Kill')awards.Kills[hero]+=250
  if(event.type==='Courier')awards.Courier[hero]+=70
  if(event.type==='Bounty')awards.Bounty[hero]+=40
  if(event.type==='Wisdom')wisdom[hero]+=280
 }
 const laneXP=team.xp-wisdom[0]-wisdom[1]
 Array.from(team.code).forEach((code,i)=>{
  if(code==='c'||code==='s')cs[Number(code==='s')]+=[38,38,38,48,68][i]
  if(laneXP)creeps[Math.max(0,i-2)]+=Math.floor([57,57,57,69,88][i]*(code==='d'?0.5:1))
 })
 // Carry rounding across creep groups so the support gets exactly its share.
 let remaining=team.share-wisdom[1],pool=laneXP
 function split(amount){
  const share=pool?Math.floor(remaining*amount/pool):0
  remaining-=share
  pool-=amount
  return [amount-share,share]
 }
 return {
  gold:{Passive:[50,team.heroes[1]?50:0],CS:cs,...awards},
  xp:{Melee:split(creeps[0]),Ranged:split(creeps[1]),Siege:split(creeps[2]),Wisdom:wisdom}
 }
}
const gainColors={Passive:'#91a6ca',CS:'#ffcf70',Kills:'#ff858b',Courier:'#c6a1ff',Bounty:'#59d5bd',
 Melee:'#a8a2ff',Ranged:'#61c9ed',Siege:'#ffc679',Wisdom:'#f499d6'}
const plainGains=document.currentScript.hasAttribute('data-plain')
function gain(team,key,hero){
 if(key==='nw'){
  const value=hero===undefined?team.nw:team.wealthChanges[hero].change
  return `<span class="money${value<0?' loss':''}">${signed(value)} NW</span>`
 }
 const parts=Object.entries(team.sources[key]).map(([name,pair])=>
  [name,hero===undefined?pair[0]+pair[1]:pair[hero]]).filter(([,n])=>n)
 const amount=parts.reduce((sum,[,n])=>sum+n,0)
 const gold=key==='gold'
 if(plainGains)return `<span class="${gold?'money':'exp'}">${signed(amount)} ${gold?'G':'XP'}</span>`
 const label=(hero===undefined?'Lane':team.heroes[hero])+' · '+(gold?'Gold':'XP')
 const detail=parts.map(([name,n])=>name+' '+n).join(', ')||'No gains'
 return `<span class="${gold?'money':'exp'} gain" tabindex="0" data-label="${label}" data-parts='${JSON.stringify(parts)}' aria-label="${label} +${amount}. ${detail}">${signed(amount)} ${gold?'G':'XP'}</span>`
}
if(!plainGains)enableGainTips()
function enableGainTips(){
const gainTip=document.createElement('div')
gainTip.id='gain-tip'
gainTip.hidden=true
gainTip.setAttribute('role','tooltip')
document.body.append(gainTip)
function showGain(e){
 const target=e.target.closest('.gain')
 if(!target)return
 const parts=JSON.parse(target.dataset.parts)
 const bar=parts.map(([name,n])=>`<i style="flex:${n};background:${gainColors[name]}"></i>`).join('')
 const rows=parts.map(([name,n])=>`<div><i style="background:${gainColors[name]}"></i>${name}<b>+${n}</b></div>`).join('')
 gainTip.innerHTML=`<div>${target.dataset.label}<b>${target.textContent}</b></div><section>${bar}</section>${rows||'No gains this interval'}`
 gainTip.hidden=false
 const rect=target.getBoundingClientRect()
 const left=rect.left+(rect.width-gainTip.offsetWidth)/2
 gainTip.style.left=Math.max(6,Math.min(left,innerWidth-gainTip.offsetWidth-6))+'px'
 const above=rect.top-gainTip.offsetHeight-9
 gainTip.style.top=(above>=6?above:rect.bottom+9)+'px'
}
for(const event of ['mouseover','focusin'])document.addEventListener(event,showGain)
for(const event of ['mouseout','focusout','scroll','click','keydown','resize'])
 window.addEventListener(event,()=>gainTip.hidden=true,true)
}

// Compare this interval only. Ties have no leading side.
function waveDelta(teams,side){
 const labels=['nw','xp'].map(key=>{
  const lead=teams[side][key]-teams[1-side][key]
  if(lead<=0)return ''
  const wealth=key==='nw'
  return `<span class="${wealth?'money':'exp'}">+${lead} ${wealth?'NW':'XP'}</span>`
 }).filter(Boolean)
 return labels.length?`<strong class="wave-edge">Δ ${labels.join(' ')}</strong>`:''
}
function rawGains(team){
 return `<div class="raw-gains">${gain(team,'nw')} ${gain(team,'xp')}</div>`
}
