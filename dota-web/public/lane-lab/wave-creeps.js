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

// Same stable outcome ordering as the archived Creep Outcomes overview.
const outcomeOrder={hit:0,miss:1,denied:2,away:3}
function waveCreeps(team,wave){
 const inRange=team.sources.xp.Melee.some(Boolean)
 return '<span class="wave-creeps">'+Array.from(team.code,(result,index)=>{
  const flag=index===2&&wave>=6&&wave%2===0
  const type=flag?'Flagbearer':['Melee','Melee','Melee','Ranged','Siege'][index]
  const outcome=result==='d'?'denied':result==='m'?(inRange?'miss':'away'):'hit'
  const hero=team.heroes[result==='s'?1:0]
  const label=type+' · '+({hit:hero,miss:'Unclaimed',denied:'Denied',away:'Outside XP range'})[outcome]
  const badge=outcome==='hit'
   ? `<img class="last-hit" src="../../lanes/mini/${hero}.png" alt="">`
   : `<b>${{miss:'–',denied:'×',away:'∅'}[outcome]}</b>`
  return {outcome,role:Number(result==='s'),html:`<span role="img" class="unit" data-outcome="${outcome}" title="${label}" aria-label="${label}"><span class="token">${unitIcon(type)}${badge}</span></span>`}
 }).sort((a,b)=>outcomeOrder[a.outcome]-outcomeOrder[b.outcome]||a.role-b.role).map(u=>u.html).join('')+'</span>'
}
