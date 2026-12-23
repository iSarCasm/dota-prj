// Each record marks a featured event inside a 30-second window.
// seconds | category | icons | tooltip | optional coaching note
const matches = [
 ['Top',['Axe','Rubick'],['Luna','Oracle'],`
14|Vision|Rubick Observer_Ward:place|Rubick plants an Observer behind the trees.
42|Block|Oracle Sentry_Ward:block|Oracle blocks the hard camp with a Sentry.
16|Trade|Luna Luna_Lucent_Beam Rubick:hit|Axe draws creep aggro. Luna clips Rubick with Lucent Beam.
48|Regen|Rubick Tango:use Axe|Rubick uses a Tango and gives one to Axe.
15|Pull|Oracle @pull Axe:loss|Oracle pulls the small camp. Axe loses the ranged creep.|Rubick can contest from the tree line while Axe holds the melee creeps outside tower range.
39|Delivery|Luna Boots_of_Speed:delivery Magic_Stick|Luna receives Boots and a Magic Stick.
08|Vision|Rubick Sentry_Ward:remove|Rubick removes Oracle’s Sentry.
51|Stack|Rubick @stack|Rubick stacks the hard camp.
17|Pull|Rubick @pull Luna|Rubick connects the stack. Luna backs away from the camp.
46|Courier|Rubick Flying_Courier_(Dire):dead Healing_Salve Oracle|Rubick kills Oracle’s courier carrying Salve.|Oracle could route the courier behind the tier one while Rubick is missing.
14|Delivery|Axe Vanguard:delivery|Axe receives Vanguard.
37|Trade|Axe Axe_Counter_Helix:twice Luna:hit|Luna takes two Helix hits trying to reach the catapult.|Use Lucent Beam to secure it from outside Axe’s reach.
09|Vision|Oracle Observer_Ward:eye Puck|Oracle’s Observer spots Puck leaving the river.
34|Regen|Oracle Clarity:use|Oracle uses a Clarity behind the tower.
13|Rune|Rubick Bottle_(Wisdom):rune|Rubick collects the Wisdom Rune.
52|Trade|Axe @pull Luna|Axe drags the next wave away from Luna.
12|Gank|Lina:move Lina_Light_Strike_Array Oracle:stun|Lina rotates through the trees and stuns Oracle.
36|Kill|Axe @sword Oracle:dead|Axe finishes Oracle. Luna retreats to the tower.|Oracle could wait behind Luna after the river ward expires.
16|Delivery|Luna Power_Treads:delivery|Luna receives Power Treads.
49|Regen|Luna Magic_Stick:use|Luna uses Magic Stick to stay in lane.
21|Siege|Axe @tower|Axe tanks tower shots for the siege creep.
44|Vision|Oracle Sentry_Ward:place Observer_Ward:remove|Oracle returns with a Sentry and clears the cliff.
08|Pull|Rubick @pull|Rubick pulls the hard camp again.
38|Trade|Luna Luna_Eclipse Axe:hit|Luna spends Eclipse to force Axe back.`],
 ['Mid',['Lina'],['Puck'],`
21|Trade|Lina Lina_Dragon_Slave @creep|Lina secures the ranged creep with Dragon Slave.
46|Regen|Puck Tango:use|Puck eats a Tango between attacks.
10|Trade|Puck Puck_Phase_Shift:dodge|Puck dodges the stun with Phase Shift.
49|Delivery|Lina Bottle:delivery|Lina receives Bottle.
03|Rune|Puck Bottle_(Water):rune|Puck bottles the north Water Rune.
34|Regen|Lina Bottle:use|Lina uses a Bottle charge under tower.
16|Vision|Lina Observer_Ward:place|Lina wards the north river approach.
42|Trade|Puck Puck_Illusory_Orb Lina:hit|Puck orbs through the wave and Lina.
04|Rune|Puck Bottle_(Water):rune Lina:loss|Lina checks the empty north spot. Puck gets the south rune.|Clear the ranged creep first. Puck has already shown on the south side.
36|Delivery|Puck Boots_of_Speed:delivery|Puck receives Boots.
19|Siege|Lina Lina_Light_Strike_Array @tower|Lina keeps the catapult alive with a stun.
48|Vision|Puck Observer_Ward:remove|Puck removes Lina’s river ward.
02|Rune|Puck Bottle_(Haste):rune|Puck takes Haste and feints a move toward top.
36|Trade|Lina @tower Puck:move|Lina pushes while Puck returns from river.
15|Delivery|Lina Arcane_Boots:delivery|Lina receives Arcane Boots.
47|Regen|Puck Bottle:twice|Puck spends two Bottle charges before the rune.
03|Gank|Lina:move Bottle_(Invisibility):rune|Lina takes Invisibility and leaves for top.
35|Siege|Puck @tower|Puck uses the empty lane to hit the tower.|Lina can shove one more wave before leaving to reduce the cost of this rotation.
22|Delivery|Puck Null_Talisman:delivery|Puck receives a Null Talisman.
40|Trade|Lina Lina_Dragon_Slave:twice Puck:hit|Lina returns and bursts Puck with two spells.
05|Rune|Lina Bottle_(Arcane):rune|Lina bottles Arcane.
51|Siege|Puck @creep|Puck clears the siege creep with a right click.
18|Vision|Lina Observer_Ward:place|Lina replaces the river Observer.
49|Trade|Puck Puck_Dream_Coil Lina:hit|Puck catches Lina with Dream Coil.`],
 ['Bottom',['Slark','Lion'],['Mars','Mirana'],`
11|Block|Mirana @eye|Mirana scouts the small camp.
56|Block|Mirana @block|Mirana stands inside the spawn box at the minute.
24|Trade|Mars Mars_Spear_of_Mars Lion:stun|Mars spears Lion against a tree.
43|Regen|Lion Healing_Salve:use|Lion uses a Salve behind his tower.
11|Delivery|Slark Wraith_Band:delivery|Slark receives a Wraith Band.
53|Stack|Lion @stack|Lion stacks the small camp.
16|Pull|Lion @pull|Lion pulls into the double stack.
37|Trade|Mirana Mirana_Sacred_Arrow Slark:stun|Mirana hits Slark with Arrow from fog.|Keep a melee creep between Slark and the tree line.
19|Vision|Lion Observer_Ward:place|Lion plants an Observer on the jungle entrance.
47|Courier|Mirana Flying_Courier_(Radiant):dead Boots_of_Speed Slark|Mirana kills Slark’s courier carrying Boots.|Send the courier behind the tower. Mirana is visible on the direct path.
13|Trade|Mars Mars_God's_Rebuke|Mars uses God’s Rebuke to contest the wave.
45|Regen|Slark Tango:use Magic_Stick:use|Slark eats a Tango and uses Magic Stick.
08|Vision|Mirana Observer_Ward:remove|Mirana clears Lion’s Observer.
39|Delivery|Mars Phase_Boots:delivery|Mars receives Phase Boots.
17|Rune|Mirana Bottle_(Wisdom):rune|Mirana picks up the Wisdom Rune.
54|Stack|Lion @stack|Lion stacks the nearby large camp.
12|Gank|Lion:move Slark:move Mirana|Lion and Slark chase Mirana into the river.|Leave Slark in XP range. Lion can scout alone until Mars shows.
40|Kill|Mars @sword Lion:dead|Mars kills Lion near the river ramp.
14|Trade|Slark @tower|Slark holds the wave alone under tower.
51|Delivery|Slark Power_Treads:delivery|Slark receives Power Treads.
18|Siege|Mars Mars_Arena_of_Blood @tower|Mars uses Arena to protect the siege wave.
43|Vision|Lion Observer_Ward:place|Lion returns and wards behind the tower.
16|Pull|Lion @pull|Lion pulls the small camp to reset the lane.
52|Regen|Mirana Enchanted_Mango:use|Mirana uses a Mango to threaten another Arrow.`]
]
const clock = t => [Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':')
const patterns=['cccd','cccm','ccsc','cmdc','ccdc','cmmd','cdcc','cscd','ccmc','cccc','mccd','cdmd']
function build(index){
 const [lane,a,b,events]=matches[index]
 let balance=0
 return events.trim().split('\n').map((line,i)=>{
  const [sec,type,icons,text,tip]=line.split('|')
  const time=clock(60*Math.floor(i/2)+Number(sec))
  const teams=[a,b].map((heroes,j)=>{
   const seed=(i*17+index*11+j*7)%31
   let code=patterns[seed%patterns.length]
   if(i===11||i===21) code+=j===Number(index===1)?'c':'m'
   if(!heroes[1]||index===2&&i===18&&j===0||index===0&&i===18&&j===1)code=code.replaceAll('s','c')
   if(index===1&&!j&&[17,18].includes(i))code='mmmm'
   if(index===2&&!j&&i===16)code='mmdm'
   if(index===0&&i===4&&!j)code='ccmd'
   if(index===0&&i===11)code=j?'cccmc':'cccdm'
   if(index===1&&i===0&&!j)code='cccc'
   if(index===1&&i===21&&j)code='cccmc'
   const away=code.startsWith('mm')
   const solo=!heroes[1]||(!code.includes('s')&&seed%3===1)||index===2&&i===18&&!j||index===0&&i===18&&j
   const xp=away?0:[...code].reduce((v,c,k)=>v+Math.floor([57,57,57,69,88][k]*(c==='d'?0.5:1)),0)
   const share=solo?0:Math.floor(xp/2)
   const gold=[...code].reduce((v,c,k)=>v+('cs'.includes(c)?[38,38,38,48,68][k]:0),0)+(type==='Kill'&&j===Number(index===2)?250:0)+(type==='Courier'&&j===Number(index===2)?70:0)
   const hp=away?0:35+seed*9+(type==='Trade'?95:0)
   const mana=away?0:[0,65,90,115,150][seed%5]
   return {heroes,code,xp,share,gold,hp,mana,cs:code.replace(/[md]/g,'').length}
  })
  const diff=teams[0].gold-teams[1].gold
  balance+=diff
  return {i,time,type,icons,text,tip,teams,diff,balance,start:clock(i*30),end:clock(i*30+30)}
 })
}
const signed=n=>n>0?'+'+n:String(n)
const lanes=matches.map((_,i)=>build(i))
const marks={c:'Core last hit',s:'Support last hit',m:'No last hit',d:'Enemy deny'}
const chips=(t,offset=0)=>[...t.code].map((c,k)=>`<i class="${c}" title="${['Melee','Melee','Melee','Ranged','Siege'][k+offset]} · ${marks[c]}">${c.toUpperCase()}</i>`).join('')
