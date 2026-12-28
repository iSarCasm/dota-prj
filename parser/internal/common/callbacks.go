// Package common shares replay state and callbacks across handlers.
package common

import (
	"reflect"

	"github.com/dotabuff/manta"
)

// CallbackGroups collects handlers by concrete type for one replay.
// Keep first-seen order because callbacks can depend on earlier handlers.
type CallbackGroups struct {
	groups  map[reflect.Type]any
	pending []func(*manta.Parser)
}

// RegisterShared lets a handler share one set of callbacks across players.
// Standalone tools have no collection phase, so register immediately there.
func RegisterShared[T ReplayHandler](p *manta.Parser, ctx *ParseContext, handler T, register func(*manta.Parser, []T)) {
	g := ctx.Callbacks
	if g == nil {
		register(p, []T{handler})
		return
	}
	if g.groups == nil {
		g.groups = make(map[reflect.Type]any)
	}
	key := reflect.TypeFor[T]()
	if _, ok := g.groups[key]; !ok {
		var players []T
		g.groups[key] = &players
		g.pending = append(g.pending, func(p *manta.Parser) { register(p, players) })
	}
	players := g.groups[key].(*[]T)
	*players = append(*players, handler)
}

// Register attaches the collected callbacks before the replay starts.
func (g *CallbackGroups) Register(p *manta.Parser) {
	for _, register := range g.pending {
		register(p)
	}
	*g = CallbackGroups{}
}
