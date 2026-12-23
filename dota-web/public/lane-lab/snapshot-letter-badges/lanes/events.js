const glyphs={
 dead:'M7 17C0 14 3 3 12 3S24 14 17 17V21H7ZM8 11h1v1H8zM15 11h1v1h-1zM12 18v3',
 sword:'M3 21 19 5 21 3 20 9 9 18M4 13l7 7',
 arrow:'M2 12h19m-7-7 7 7-7 7',
 hit:'M14 2 4 14h7l-1 8 10-13h-7z',
 loss:'M12 3v17m-7-7 7 7 7-7',
 stun:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 place:'M12 4v16M4 12h16',
 use:'M3 12l6 6L21 5',
 move:'M4 20 20 4M7 4h13v13',
 remove:'M5 5l14 14M5 19 19 5',
 delivery:'M12 2v13m-6-6 6 6 6-6M3 15v6h18v-6',
 rune:'M12 2 4 12l8 10 8-10z',
 twice:'M3 10l6 6m0-6-6 6M13 8q3-5 7 0 1 3-7 9h8',
 tower:'M5 3v6l2 3-2 9h14l-2-9 2-3V3h-4v3H9V3zM7 12h10',
 creep:'M3 4l5 4h8l5-4-2 13-7 5-7-5ZM8 12l2 1m6-1-2 1',
 pull:'M20 20v-7q0-6-6-6H3m5-5L3 7l5 5',
 stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 block:'M5 5l14 14M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
 dodge:'M2 17q9 0 10-9l-5 3m5-3 3 5M16 19l6-6'
}
function glyph(name,cls=''){
 return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[name]}"/></svg>`
}
const radiantHeroes=matches.flatMap(m=>m[1])
const direHeroes=matches.flatMap(m=>m[2])
function sequence(r,compact=false){
 const tiles=r.icons.split(' ').map(token=>{
  if(token.startsWith('@'))return glyph(token.slice(1))
  const [name,badge]=token.replaceAll('_',' ').split(':')
  const dire=direHeroes.includes(name)
  const hero=dire||radiantHeroes.includes(name)
  return `<span class="tile ${badge||''}"><img alt="" src="../../lanes/${hero?'':'events/'}${name}.png" class="${hero?'hero':''} ${dire?'dire':''}">${badge?glyph(badge,'badge'):''}</span>`
 })
 if(!compact&&tiles.length>1)tiles.splice(1,0,glyph('arrow','arrow'))
 return `<span class="sequence" role="img" aria-label="${r.time} · ${r.text}" ${compact?'':'tabindex="0"'}>${tiles.join('')}</span>`
}
const hint=document.createElement('div')
hint.id='event-hint'
hint.hidden=true
hint.setAttribute('aria-hidden','true')
document.body.append(hint)
function showHint(e){
 const target=e.target.closest('.sequence,.unit')||e.target.closest('button.row')?.querySelector('.sequence')
 if(!target)return
 hint.textContent=target.getAttribute('aria-label')
 hint.hidden=false
 const box=target.getBoundingClientRect()
 hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,box.left))+'px'
 hint.style.top=(box.bottom+hint.offsetHeight+10<innerHeight?box.bottom+7:box.top-hint.offsetHeight-7)+'px'
}
for(const event of ['mouseover','focusin'])document.addEventListener(event,showHint)
for(const event of ['mouseout','focusout','scroll','click'])document.addEventListener(event,()=>hint.hidden=true,true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hint.hidden=true})
