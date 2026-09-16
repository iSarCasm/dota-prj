package matchsummary

import (
	"github.com/dotabuff/manta"
	"github.com/dotabuff/manta/dota"
)

// DamageReceived is hero-vs-hero damage taken by the analyzed hero (combat-log reconstruction).
type DamageReceived struct {
	Total  uint32            `json:"total"`
	ByType map[string]uint32 `json:"by_type"`
	Matrix *InflictorMatrix  `json:"matrix,omitempty"`
}

func newDamageReceived() DamageReceived {
	return DamageReceived{ByType: make(map[string]uint32)}
}

func (h *Handler) onDamageReceived(p *manta.Parser, m *dota.CMsgDOTACombatLogEntry) {
	if !m.GetIsTargetHero() || m.GetIsTargetIllusion() {
		return
	}

	targetName, ok := lookupCombatName(p, m.GetTargetName())
	if !ok || heroClassFromNPC(targetName) != h.heroClass {
		return
	}

	sourceName, ok := lookupCombatName(p, m.GetDamageSourceName())
	if !ok {
		sourceName, ok = lookupCombatName(p, m.GetAttackerName())
		if !ok {
			return
		}
	}
	sourceClass := heroClassFromNPC(sourceName)
	if sourceClass == "" || sourceClass == h.heroClass {
		return
	}

	amount := m.GetValue()
	if amount == 0 {
		return
	}

	h.summary.DamageReceived.Total += amount
	damageType := damageTypeLabel(m.GetDamageType())
	h.summary.DamageReceived.ByType[damageType] += amount
	if h.damageReceivedMatrix == nil {
		h.damageReceivedMatrix = make(inflictorHeroAccumulator)
	}
	h.damageReceivedMatrix.add(inflictorKey(p, m), sourceName, amount)
}
