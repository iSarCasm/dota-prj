// Player columns: hero, melee, ranged, siege, neutral, denies, XP, net worth.
const lanes = [
  {
    name:'Top', players:[
      ['Axe',33,10,1,7,9,5040,4350],['Rubick',4,2,0,2,3,2420,1890],
      ['Juggernaut',25,6,1,3,4,3950,3370],['Crystal Maiden',3,1,0,2,2,2250,1630]
    ],
    lead:[0,-80,-110,50,180,220,430,810,760,940,1120,1080,1240],
    why:'Axe secured 12 more lane creeps than Juggernaut. Rubick kept the small camp blocked, then Puck’s rotation forced Juggernaut out of another wave.',
    events:[
      ['00:42','Vision','Rubick blocks the small camp with a Sentry.'],
      ['01:16','Trade','Crystal Maiden spends 115 mana on Nova. Axe loses 170 HP and eats a Tango.'],
      ['02:15','Pull','Crystal Maiden leaves for the blocked camp. Axe denies the ranged creep.','Check the spawn before leaving lane. Deward first or stay in XP range for the ranged creep.'],
      ['03:12','Delivery','Axe receives Boots of Speed and a Ring of Protection.'],
      ['04:18','Pull','Rubick pulls the hard camp. Axe takes the next wave solo for 240 XP.'],
      ['05:38','Courier','Rubick kills Juggernaut’s courier carrying a Healing Salve.'],
      ['06:24','Gank','Puck arrives with Haste. Axe kills Juggernaut and collects the next wave uncontested.','With Puck missing and no regen, retreat behind the tower until the river is visible.'],
      ['08:10','Delivery','Juggernaut receives Phase Boots and uses the delayed Salve.'],
      ['10:22','Farm','Axe takes the siege creep and three melee creeps while Juggernaut farms the jungle.']
    ]
  },
  {
    name:'Mid', players:[['Puck',32,12,2,2,6,5740,4320],['Ember Spirit',36,13,2,4,9,6160,4680]],
    lead:[0,40,90,20,-80,30,120,-140,-240,-110,-290,-310,-360],
    why:'Ember took two waves during Puck’s top rotation and finished 420 XP ahead. Puck traded personal farm for a kill in top lane.',
    events:[
      ['00:24','Farm','Puck secures the ranged creep with Illusory Orb and gets 69 XP.'],
      ['01:47','Delivery','Puck receives Bottle.'],
      ['02:02','Rune','Ember takes the south Water Rune and refills Bottle.'],
      ['03:35','Trade','Ember spends 100 mana on Flame Guard. Puck loses 240 HP and uses two Bottle charges.'],
      ['04:44','Vision','Puck places an Observer overlooking the north rune.'],
      ['06:01','Rune','Puck bottles Haste and immediately heads top with the wave near mid river.','Clear the wave with Orb before rotating. Ember will have to choose between following and defending his tower.'],
      ['06:45','Farm','Ember finishes the second uncontested wave and reaches level seven.'],
      ['08:03','Rune','Ember claims Double Damage at the south rune.'],
      ['08:08','Gank','Ember heads bottom. Puck follows with a teleport as the dive starts.'],
      ['09:32','Delivery','Ember receives Phase Boots.'],
      ['11:20','Farm','Ember denies two melee creeps under Puck’s tower.']
    ]
  },
  {
    name:'Bottom', players:[
      ['Drow Ranger',36,11,2,4,8,4780,4290],['Witch Doctor',3,2,0,3,2,2670,1920],
      ['Tidehunter',30,9,1,4,5,4260,3720],['Lion',4,1,0,1,1,2380,1770]
    ],
    lead:[0,60,120,260,200,310,380,290,-50,270,530,590,720],
    why:'Drow finished nine lane creeps ahead of Tidehunter. A successful pull gave her solo XP, and the counter-gank cleared space for the siege wave.',
    events:[
      ['00:53','Vision','Lion body-blocks the small camp through the minute mark.'],
      ['01:52','Pull','Witch Doctor stacks the small camp.'],
      ['02:16','Pull','Witch Doctor pulls the stack. Drow gets 240 solo XP near her tower.'],
      ['03:22','Trade','Drow spends 60 mana on Frost Arrows. Tidehunter loses 280 HP and uses a Tango.'],
      ['04:54','Delivery','Drow receives Power Treads and a Magic Stick.'],
      ['06:50','Vision','Witch Doctor places an Observer near the river entrance.'],
      ['07:42','Courier','Lion kills Witch Doctor’s courier on the river path.'],
      ['08:18','Gank','Ember dives Drow with Double Damage. She uses Magic Stick and survives.','Lion had already spent Earth Spike. Wait for the stun or pressure the tower from outside its range.'],
      ['08:26','Gank','Puck teleports in. Witch Doctor stuns Lion and Drow secures the kill.'],
      ['10:35','Farm','Drow takes the siege creep and denies her own ranged creep.']
    ]
  }
]
const content = document.querySelector('#content')
const compare = document.querySelector('#compare')
const timeline = document.querySelector('#timeline')
let selected = 0, chronological = location.hash === "#timeline", filter = 'All events'
const portrait = name => `<img src="../../../lanes/${name}.png" alt="${name}" title="${name}">`
const total = (players, index) => players.reduce((sum,p)=>sum+p[index],0)
function card(lane,i){
  const half = lane.players.length/2
  const radiant = lane.players.slice(0,half), dire = lane.players.slice(half)
  const gold = lane.lead.at(-1), xp = total(radiant,6)-total(dire,6)
  const side = n => n>0?'r':'d'
  const points = lane.lead.map((n,m)=>m*25+','+(30-n/45)).join(' ')
  const pair = team => `<span class="pair">${team.map(p=>portrait(p[0])).join('')}</span>`
  return `<button class="card" aria-pressed="${selected===i}" onclick="selected=${i};render()">
    <span class="row"><b>${lane.name} lane</b><span class="label ${side(gold)}">${gold>0?'Radiant':'Dire'} ahead</span></span>
    <span class="teams">${pair(radiant)}<small>vs</small>${pair(dire)}</span>
    <span class="row"><span class="lead ${side(gold)}">+${Math.abs(gold).toLocaleString('en-US')} gold</span><span class="${side(xp)}">+${Math.abs(xp)} XP</span></span>
    <span><svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Radiant gold lead by minute: ${lane.lead}">
    <defs><linearGradient id="line${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="60">
    <stop offset="50%" stop-color="var(--green)"/><stop offset="50%" stop-color="var(--red)"/></linearGradient></defs>
    <path d="M0 30H300" stroke="#637187" stroke-dasharray="4 4"/>
    <polygon points="${points} 300,30" fill="url(#line${i})" opacity=".15"/>
    <polyline points="${points}" stroke="url(#line${i})" stroke-width="2.5" fill="none"/></svg>
    <span class="row muted">0:00 <span>Gold lead</span> 12:00</span></span></button>`
}
function breakdown(lane){
  return `<article class="split"><div class="scroll"><h2>${lane.name} lane at 12:00</h2>
  <table><thead><tr>${['Hero','Melee','Ranged','Siege','Neutral','Denies','XP','Worth'].map(s=>'<th>'+s+'</th>').join('')}</tr></thead>
  <tbody>${lane.players.map(([name,...stats],i)=>`<tr><td class="${i<lane.players.length/2?'r':'d'}">${portrait(name)}${name}</td>${stats.map(n=>'<td>'+n+'</td>').join('')}</tr>`).join('')}</tbody></table>
  <small>Creep kills by type · XP earned · Net worth in gold</small></div>
  <aside><div class="label gold">Why the gap?</div><p>${lane.why}</p></aside></article>`
}
const matches = e => filter==='All events'||filter===e[1]||(filter==='Tips only'&&e[3])
function eventRow([time,type,text,tip]){
  return `<div class="event"><time>${time}</time><small>${type}</small><div>${text}
  ${tip?`<p><b class="gold">Try instead</b>　${tip}</p>`:''}</div></div>`
}
function bands(){
  return '<div class="band"><span></span>'+lanes.map(l=>'<h3>'+l.name+'</h3>').join('')+'</div>'+
    Array.from({length:6},(_,i)=>{
      const groups = lanes.map(l=>l.events.filter(e=>matches(e)&&Math.floor(parseInt(e[0])/2)===i))
      if(!groups.some(g=>g.length)) return ''
      return `<div class="band"><strong>${2*i}–${2*i+2}m</strong>${groups.map((g,j)=>`<section data-lane="${lanes[j].name}">${g.map(eventRow).join('')}</section>`).join('')}</div>`
    }).join('')
}
function render(){
  compare.setAttribute('aria-pressed',!chronological)
  timeline.setAttribute('aria-pressed',chronological)
  const lane = lanes[selected]
  const options = ['All events','Tips only',...new Set(lanes.flatMap(l=>l.events.map(e=>e[1])))]
  content.innerHTML = (chronological?'':`<div class="grid">${lanes.map(card).join('')}</div>`+breakdown(lane))+
    `<article><div class="row tools"><h2>${chronological?'All lanes':lane.name+' lane'} · Key events</h2>
    <select aria-label="Event filter" onchange="filter=this.value;render()">${options.map(o=>`<option ${o===filter?'selected':''}>${o}</option>`).join('')}</select></div>
    ${chronological?bands():lane.events.filter(matches).map(eventRow).join('')||'<p>No matching events in this lane.</p>'}</article>`
}
compare.onclick=()=>{location.hash="comparison"}
timeline.onclick=()=>{location.hash="timeline"}
window.onhashchange=()=>{chronological=location.hash==="#timeline";render()}
render()
