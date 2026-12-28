// Package strategic_states classifies hero activity from combat and entity events.
package strategic_states

import (
	"dota2/internal/common"
	"dota2/internal/creeps"
	"dota2/internal/timeandpauses"
	"errors"

	"github.com/dotabuff/manta"
	"github.com/dotabuff/manta/dota"
)

// Strategic states recorded in the hero timeline.
const (
	StateDead     = "dead"
	StateRoaming  = "roaming"
	StateFarming  = "farming"
	StateFighting = "fighting"

	SubstateJungle = "jungle"
	SubstateLane   = "lane"

	// farmingTimeoutSec: after this many seconds without creep damage, state goes back to roaming
	farmingTimeoutSec = 10.0
	// fightingTimeoutSec: after this many seconds without hero damage (or buff to/from hero in combat), state leaves fighting
	fightingTimeoutSec = 10.0
)

// Snapshot is a single strategic state at a point in time.
type Snapshot struct {
	TickTime float32 `json:"tick_time"`
	GameTime float32 `json:"game_time"`
	State    string  `json:"state"`
	Substate string  `json:"substate,omitempty"` // "jungle" or "lane" when state is "farming"
}

// Handler implements common.ReplayHandler for strategic state extraction (dead / roaming / farming / fighting).
type Handler struct {
	heroClass        string
	snapshots        []Snapshot
	lastState        string
	lastSubstate     string
	lastFarmingTime  float32
	lastFightingTime float32
	// lastHeroDamageTime: for each hero class, last game time they dealt or received hero damage (damage only, not deaths). Used to define "in combat" for buff propagation.
	lastHeroDamageTime   map[string]float32
	timeAndPausesHandler *timeandpauses.Handler
}

// NewHandler creates a strategic_states handler.
func NewHandler(timeAndPausesHandler *timeandpauses.Handler) *Handler {
	return &Handler{
		snapshots:            make([]Snapshot, 0, 256),
		lastState:            "",
		lastHeroDamageTime:   make(map[string]float32, 32),
		timeAndPausesHandler: timeAndPausesHandler,
	}
}

// Init validates config and allocates state.
func (h *Handler) Init(ctx *common.ParseContext) error {
	h.heroClass = common.HeroNameToClass(ctx.HeroName)
	if h.heroClass == "" {
		return common.ErrInvalidHeroName
	}
	if h.timeAndPausesHandler == nil {
		return errors.New("strategic_states handler requires timeandpauses dependency")
	}
	return nil
}

// creepSubstateFromTargetName returns "jungle", "lane", or "" if target is not a creep we track.
// Combat log target names: npc_dota_neutral_*, npc_dota_creep_goodguys_*, npc_dota_creep_badguys_*,
// npc_dota_creep_siege*, npc_dota_goodguys_siege, npc_dota_badguys_siege.
func creepSubstateFromTargetName(targetName string) string {
	return creeps.TypeFromTargetName(targetName)
}

// isHeroInCombat returns true if the hero had dealt or received hero damage within fightingTimeoutSec. Buffs do not set this; only damage does (buffs are not contagious).
func (h *Handler) isHeroInCombat(heroClass string, gameTime float32) bool {
	t, ok := h.lastHeroDamageTime[heroClass]
	if !ok {
		return false
	}
	return gameTime-t <= fightingTimeoutSec
}

// RegisterCallbacks registers strategic_states callbacks.
func (h *Handler) RegisterCallbacks(p *manta.Parser, _ *common.ParseContext) {
	p.Callbacks.OnCMsgDOTACombatLogEntry(func(m *dota.CMsgDOTACombatLogEntry) error {
		if h.timeAndPausesHandler.IsGameEnded() {
			return nil
		}
		kind := m.GetType()
		if kind != dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_DAMAGE && kind != dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_MODIFIER_ADD {
			return nil
		}
		attacker, ok := p.LookupStringByIndex("CombatLogNames", int32(m.GetAttackerName()))
		if !ok {
			return nil
		}
		target, ok := p.LookupStringByIndex("CombatLogNames", int32(m.GetTargetName()))
		if !ok {
			return nil
		}
		sourceClass := common.GetHeroClassName(attacker)
		targetClass := common.GetHeroClassName(target)
		now := h.timeAndPausesHandler.CurrentGameTime()
		if kind == dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_MODIFIER_ADD {
			h.onModifier(sourceClass, targetClass, now)
		} else if m.GetIsAttackerHero() && m.GetIsTargetHero() && !m.GetIsAttackerIllusion() && !m.GetIsTargetIllusion() {
			h.onHeroDamage(sourceClass, targetClass, now)
		} else if sourceClass == h.heroClass {
			h.onCreepDamage(target, now)
		}
		return nil
	})
	p.OnEntity(h.onEntity)
}

func (h *Handler) transition(state, substate string, now float32) {
	if h.lastState == state && h.lastSubstate == substate {
		return
	}
	h.lastState, h.lastSubstate = state, substate
	h.snapshots = append(h.snapshots, Snapshot{TickTime: h.timeAndPausesHandler.CurrentTickTime(), GameTime: now, State: state, Substate: substate})
}

func (h *Handler) onHeroDamage(source, target string, now float32) {
	if source != "" {
		h.lastHeroDamageTime[source] = now
	}
	if target != "" {
		h.lastHeroDamageTime[target] = now
	}
	if h.lastState != StateDead && (source == h.heroClass || target == h.heroClass) {
		h.lastFightingTime = now
		h.transition(StateFighting, "", now)
	}
}

// Buffs can join a fight but cannot propagate combat status to another hero.
func (h *Handler) onModifier(source, target string, now float32) {
	if source == "" || target == "" || h.lastState == StateDead {
		return
	}
	other := target
	if target == h.heroClass {
		other = source
	} else if source != h.heroClass {
		return
	}
	if h.isHeroInCombat(other, now) {
		h.lastFightingTime = now
		h.transition(StateFighting, "", now)
	}
}

func (h *Handler) onCreepDamage(target string, now float32) {
	substate := creepSubstateFromTargetName(target)
	if substate == "" {
		return
	}
	h.lastFarmingTime = now
	if h.lastState != StateDead && h.lastState != StateFighting {
		h.transition(StateFarming, substate, now)
	}
}

func (h *Handler) onEntity(e *manta.Entity, _ manta.EntityOp) error {
	if e == nil || h.timeAndPausesHandler.IsGameEnded() || e.GetClassName() != h.heroClass || !common.IsRealHero(e, h.timeAndPausesHandler.PreGameStartTime()) {
		return nil
	}
	health, ok := e.GetInt32("m_iHealth")
	if !ok {
		return nil
	}
	now := h.timeAndPausesHandler.CurrentGameTime()
	switch {
	case health <= 0:
		h.transition(StateDead, "", now)
	case h.lastState == "", h.lastState == StateFighting && now-h.lastFightingTime >= fightingTimeoutSec, h.lastState == StateFarming && now-h.lastFarmingTime >= farmingTimeoutSec:
		h.transition(StateRoaming, "", now)
	}
	return nil
}

// Output returns the handler's contribution to the final JSON (key "strategic_states").
func (h *Handler) Output(_ *common.ParseContext) map[string]interface{} {
	return map[string]interface{}{"strategic_states": h.snapshots}
}
