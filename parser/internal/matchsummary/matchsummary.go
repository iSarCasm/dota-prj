// Package matchsummary aggregates match statistics for each hero.
package matchsummary

import (
	"dota2/internal/common"
	"dota2/internal/timeandpauses"
	"strings"

	"github.com/dotabuff/manta"
	"github.com/dotabuff/manta/dota"
)

// Summary is the match summary output for the analyzed hero.
type Summary struct {
	KDA            KDA            `json:"kda"`
	HeroDamage     HeroDamage     `json:"hero_damage"`
	DamageReceived DamageReceived `json:"damage_received"`
	TowerDamage    TowerDamage    `json:"tower_damage"`
	Healing        Healing        `json:"healing"`
	HeroesKilled   []HeroKillRow  `json:"heroes_killed"`
}

// Handler implements common.ReplayHandler for end-game match summary stats.
type Handler struct {
	timeAndPausesHandler *timeandpauses.Handler
	heroClass            string
	playerID             uint32
	hasPlayerID          bool
	heroesKilled         map[string]int
	heroDamageMatrix     inflictorHeroAccumulator
	damageReceivedMatrix inflictorHeroAccumulator
	healingMatrix        inflictorHeroAccumulator
	summary              Summary
}

// NewHandler creates a match summary handler.
func NewHandler(timeAndPausesHandler *timeandpauses.Handler) *Handler {
	return &Handler{
		timeAndPausesHandler: timeAndPausesHandler,
		summary: Summary{
			HeroDamage:     newHeroDamage(),
			DamageReceived: newDamageReceived(),
		},
	}
}

// Init initializes the hero summary.
func (h *Handler) Init(ctx *common.ParseContext) error {
	h.heroClass = common.HeroNameToClass(ctx.HeroName)
	if h.heroClass == "" {
		return common.ErrInvalidHeroName
	}
	return nil
}

// RegisterCallbacks tracks entity updates for the hero summary.
func (h *Handler) RegisterCallbacks(p *manta.Parser, _ *common.ParseContext) {
	p.OnEntity(func(e *manta.Entity, _ manta.EntityOp) error {
		if e == nil || h.hasPlayerID {
			return nil
		}
		if e.GetClassName() != h.heroClass {
			return nil
		}
		pid, ok := e.GetUint32("m_iPlayerID")
		if !ok {
			return nil
		}
		h.playerID = pid
		h.hasPlayerID = true
		return nil
	})

	p.Callbacks.OnCMsgDOTACombatLogEntry(func(m *dota.CMsgDOTACombatLogEntry) error {
		switch m.GetType() {
		case dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_HEAL:
			h.onHeal(p, m)
		case dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_DAMAGE:
			h.onHeroDamage(p, m)
			h.onDamageReceived(p, m)
			h.onTowerDamage(p, m)
		case dota.DOTA_COMBATLOG_TYPES_DOTA_COMBATLOG_DEATH:
			if !m.GetIsTargetHero() {
				return nil
			}
			h.onHeroDeath(p, m)
		}
		return nil
	})
}

// Output returns the hero summary for the replay report.
func (h *Handler) Output(_ *common.ParseContext) map[string]interface{} {
	h.summary.HeroesKilled = h.heroesKilledTable()
	h.summary.HeroDamage.Matrix = buildInflictorMatrix(h.heroDamageMatrix)
	h.summary.DamageReceived.Matrix = buildInflictorMatrix(h.damageReceivedMatrix)
	h.summary.Healing.Matrix = buildInflictorMatrix(h.healingMatrix)
	return map[string]interface{}{
		"match_summary": h.summary,
	}
}

func lookupCombatName(p *manta.Parser, idx uint32) (string, bool) {
	if idx == 0 {
		return "", false
	}
	s, ok := p.LookupStringByIndex("CombatLogNames", int32(idx))
	if !ok || strings.TrimSpace(s) == "" {
		return "", false
	}
	return s, true
}

func heroClassFromNPC(npc string) string {
	return common.GetHeroClassName(npc)
}
