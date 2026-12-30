// Mock starting gold after shopping, carried items, then changes at wave end.
// A purchase may spend gold before the courier reaches the hero.
const loadouts={
 Axe:[160,['Quelling Blade','Gauntlets of Strength','Iron Branch'],[
  [4,0,'Tango'],[6,0,'','Tango'],[11,1700,'Vanguard'],[14,500,'Boots of Speed'],
  [17,365,'Bracer','Gauntlets of Strength'],[20,550,'Chainmail'],[24,450,'Phase Boots','Boots of Speed','Chainmail']]],
 Rubick:[30,['Wind Lace','Tango','Sentry Ward','Observer Ward','Iron Branch'],[
  [1,0,'','Observer Ward'],[4,0,'','Tango'],[7,0,'','Sentry Ward'],[9,500,'Boots of Speed'],
  [13,0,'Healing Lotus'],[15,200,'Magic Stick'],[18,0,'','Healing Lotus'],[20,-25,'','Iron Branch'],[21,225,'Magic Wand','Magic Stick'],[24,250,'Fluffy Hat']]],
 Luna:[25,['Slippers of Agility','Circlet','Iron Branch'],[
  [4,500],[5,200],[6,0,'Boots of Speed'],[6,0,'Magic Stick'],[9,210,'Wraith Band','Slippers of Agility','Circlet'],
  [15,450,'Gloves of Haste'],[19,450,'Power Treads','Boots of Speed','Gloves of Haste'],[19,0,'Healing Lotus'],
  [21,900,'Morbid Mask'],[23,250,'Magic Wand','Magic Stick']]],
 Oracle:[65,['Sentry Ward','Observer Ward','Clarity','Magic Stick'],[
  [2,0,'','Sentry Ward'],[7,0,'Healing Lotus'],[9,500,'Boots of Speed'],[10,100],[13,0,'','Observer Ward'],
  [14,0,'','Clarity'],[16,0,'Healing Salve'],[17,0,'','Healing Lotus'],[20,250,'Magic Wand','Magic Stick'],
  [21,50,'Sentry Ward'],[22,0,'','Sentry Ward'],[24,250,'Wind Lace']]],
 Lina:[90,['Iron Branch','Observer Ward','Circlet'],[
  [3,675],[4,0,'Bottle'],[7,0,'','Observer Ward'],[9,500,'Boots of Speed'],[12,200,'Magic Stick'],
  [15,900,'Arcane Boots','Boots of Speed'],[18,250,'Magic Wand','Magic Stick'],[20,0,'Observer Ward'],
  [23,0,'','Observer Ward'],[24,1000,'Staff of Wizardry']]],
 Puck:[75,['Tango','Iron Branch','Circlet'],[
  [2,0,'','Tango'],[4,675,'Bottle'],[10,500,'Boots of Speed'],[11,50,'Sentry Ward'],[12,0,'','Sentry Ward'],
  [14,200,'Magic Stick'],[19,350,'Null Talisman','Circlet'],[24,2250,'Blink Dagger']]],
 Slark:[55,['Quelling Blade','Tango','Slippers of Agility','Circlet'],[
  [3,210],[5,0,'Wraith Band','Slippers of Agility','Circlet'],[7,200,'Magic Stick'],[10,500],[12,0,'','Tango'],
  [13,0,'Healing Lotus'],[14,0,'Boots of Speed'],[16,450,'Gloves of Haste'],[17,0,'','Healing Lotus'],
  [19,0,'Healing Lotus'],[20,450,'Power Treads','Boots of Speed','Gloves of Haste'],[23,1000,'Blade of Alacrity']]],
 Lion:[80,['Healing Salve','Observer Ward','Magic Stick','Iron Branch'],[
  [4,0,'','Healing Salve'],[9,0,'','Observer Ward'],[10,500,'Boots of Speed'],[14,250,'Wind Lace'],
  [19,250,'Magic Wand','Magic Stick'],[21,0,'Observer Ward'],[22,0,'','Observer Ward'],[24,225,'Infused Raindrops']]],
 Mars:[55,['Quelling Blade','Gauntlets of Strength','Iron Branch'],[
  [5,365,'Bracer','Gauntlets of Strength'],[7,0,'Healing Lotus'],[8,500,'Boots of Speed'],[10,0,'','Healing Lotus'],
  [11,550,'Chainmail'],[14,450,'Phase Boots','Boots of Speed','Chainmail'],[17,200,'Magic Stick'],[21,250,'Magic Wand','Magic Stick']]],
 Mirana:[30,['Enchanted Mango','Sentry Ward','Wind Lace','Iron Branch'],[
  [9,500,'Boots of Speed'],[13,0,'','Sentry Ward'],[14,200,'Magic Stick'],[18,250,'Magic Wand','Magic Stick'],
  [22,250,'Fluffy Hat'],[24,0,'','Enchanted Mango']]]
}
// Inclusive wave ranges. Backpack items move out of active slots.
// Courier and stash purchases have already been deducted from spare gold.
const storage={
 Axe:[[1,5,'backpack','Iron Branch'],[14,16,'backpack','Iron Branch']],
 Rubick:[[1,6,'backpack','Iron Branch'],[13,17,'backpack','Healing Lotus']],
 Luna:[[4,4,'stash','Boots of Speed'],[5,5,'courier','Boots of Speed'],[5,5,'stash','Magic Stick'],[5,8,'backpack','Iron Branch'],[19,24,'backpack','Iron Branch']],
 Oracle:[[10,15,'courier','Healing Salve'],[10,15,'backpack','Healing Lotus']],
 Lina:[[3,3,'courier','Bottle'],[3,6,'backpack','Iron Branch'],[20,22,'backpack','Iron Branch']],
 Puck:[[11,11,'backpack','Iron Branch'],[19,24,'backpack','Iron Branch']],
 Slark:[[3,3,'stash','Wraith Band Recipe'],[4,4,'courier','Wraith Band Recipe'],[10,13,'courier','Boots of Speed'],[13,16,'backpack','Healing Lotus']],
 Lion:[[1,3,'backpack','Iron Branch'],[21,22,'backpack','Iron Branch']],
 Mars:[[7,9,'backpack','Healing Lotus']],
 Mirana:[[1,8,'backpack','Iron Branch']]
}
// Illustrative item values. Purchases and upgrades exchange gold for equal item value.
const itemValues={'Iron Branch':50,'Sentry Ward':50,Tango:30,Clarity:50,'Healing Salve':100,'Enchanted Mango':65}
function addNetWorth(team,row){
 const changes=team.heroes.map((name,k)=>{
  const income=k?team.supportGold:team.gold-team.supportGold
  const died=row.type==='Kill'&&row.icons.split(' ').includes(name+':dead')
  const deathLoss=died?180:0
  let change=income-deathLoss
  for(const [wave,cost,add,...removed] of loadouts[name][2]){
   if(wave!==row.i+1||add)continue
   // A sale has a negative cost (refund). Using a consumable has no refund.
   for(const item of removed)change-=itemValues[item]||0
   if(cost<0)change-=cost
  }
  return {change,deathLoss}
 })
 team.wealthChanges=changes
 team.nw=changes.reduce((sum,x)=>sum+x.change,0)
}
function inventoryHistory(rows){
 const heroes=rows[0].teams.map(t=>t.heroes.map(name=>{
  const [gold,items]=loadouts[name]
  return {name,gold,items:items.slice()}
 }))
 const history=rows.map((row,i)=>row.teams.map((team,j)=>heroes[j].map((hero,k)=>{
  hero.gold+=(k?team.supportGold:team.gold-team.supportGold)-team.wealthChanges[k].deathLoss
  for(const [wave,cost,add,...remove] of loadouts[hero.name][2]){
   if(i+1!==wave)continue
   hero.gold-=cost
   hero.items=hero.items.filter(item=>!remove.includes(item))
   if(add)hero.items.push(add)
  }
  const snapshot={...hero,items:hero.items.slice(),backpack:[],courier:[],stash:[]}
  for(const [first,last,location,item] of storage[hero.name]||[]){
   if(i+1<first||i+1>last)continue
   if(location==='backpack')snapshot.items=snapshot.items.filter(x=>x!==item)
   snapshot[location].push(item)
  }
  return snapshot
 })))
 // Match the two sides by role and reserve the same space at every timestamp.
 const extraRows=heroes[0].map((_,role)=>Math.max(...history.flatMap(teams=>teams.map(team=>{
  const h=team[role]
  return Number(h.backpack.length>0)+Number(h.courier.length+h.stash.length>0)
 }))))
 for(const teams of history)for(const team of teams){
  team.forEach((hero,role)=>{hero.extraRows=extraRows[role]})
 }
 return history
}
const storageIcons={
 backpack:'M8 7V5a4 4 0 0 1 8 0v2M4 21V10q0-4 4-4h8q4 0 4 4v11ZM8 21v-7h8v7',
 courier:'M21 5L3 13l8 2 2 7zM11 15L21 5',
 stash:'M3 9h18v12H3zM3 9l3-5h12l3 5M3 13h18M12 12v4'
}
function storageRow(hero,locations){
 const groups=locations.filter(loc=>hero[loc].length).map(loc=>{
  const label=loc[0].toUpperCase()+loc.slice(1)
  return `<span class="storage-group ${loc}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${storageIcons[loc]}"/></svg>${hero[loc].map(item=>`<img src="../../lanes/events/${item}.png" alt="${label} · ${item}" title="${hero.name} · ${label} · ${item}">`).join('')}</span>`
 })
 return groups.length?`<div class="storage-row">${groups.join('')}</div>`:''
}
function inventoryPanel(heroes,side){
 return `<div class="loadouts ${side}">${heroes.map(hero=>{
  const {name,gold,items}=hero
  return `
  <div class="loadout">
   ${portrait(name)}
   <div class="inventory" style="--extra-rows:${hero.extraRows}"><div class="bag">${Array.from({length:Math.max(6,items.length)},(_,i)=>{
    const item=items[i]
    return item?`<img src="../../lanes/events/${item}.png" alt="${item}" title="${name} · ${item}">`:'<span></span>'
   }).join('')}</div>
   ${storageRow(hero,['backpack'])}
   ${storageRow(hero,['courier','stash'])}</div>
   <strong class="money"  title="${name} · Unspent gold">${gold} G</strong>
  </div>`}).join('')}</div>`
}
