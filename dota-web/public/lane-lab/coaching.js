const laneHints={
 Vision:'Check which approach the ward covers. Play closer to that side of the lane.',
 Block:'Check the camp at the next minute mark. If it stays empty, look for a blocking ward.',
 Courier:'Route the courier behind your tower when an enemy support is missing.',
 Delivery:'Compare the new items before taking the next trade.',
 Gank:'Watch the minimap just before the rotation. Which missing hero gave the earliest warning?',
 Kill:'Check the wave after the kill. Can you push it under the tower before the enemy returns?',
 Pull:'Watch where the next waves meet. Contest the pull if it would leave your core exposed.',
 Regen:'Compare remaining regen before spending health to contest another creep.',
 Rune:'Push the wave before moving to the rune so fewer creeps die while you are away.',
 Siege:'Keep melee creeps in front of the siege creep to give it more time to hit the tower.',
 Stack:'Check the next wave before leaving to stack. Can your lane partner safely stay in XP range?',
 Trade:'Watch creep aggro during the trade. Step back if enemy creeps turn on you.'
}

function coachingRow(r){
 const hint=r.tip||laneHints[r.type]
 return `<tr data-tip="${r.i}" class="hero-row ${waveTone(r)}"><td></td><td colspan="3" class="advice"><small>${r.time} · ${r.text}</small><br>◆ ${hint}</td></tr>`
}
