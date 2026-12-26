package common

import (
	"slices"
	"testing"

	"github.com/dotabuff/manta"
)

type firstHandler struct{ ReplayHandler }
type secondHandler struct{ ReplayHandler }

func TestSharedCallbacks(t *testing.T) {
	ctx := ParseContext{Callbacks: &CallbackGroups{}}
	other := ctx
	a, b := &firstHandler{}, &firstHandler{}
	var calls []string
	register := func(_ *manta.Parser, players []*firstHandler) {
		if !slices.Equal(players, []*firstHandler{a, b}) {
			t.Fatal("expected both players in registration order")
		}
		calls = append(calls, "first")
	}
	RegisterShared(nil, &ctx, a, register)
	RegisterShared(nil, &ctx, &secondHandler{}, func(_ *manta.Parser, players []*secondHandler) {
		calls = append(calls, "second")
	})
	RegisterShared(nil, &other, b, register)
	if len(calls) != 0 {
		t.Fatal("callbacks registered before all players were ready")
	}
	ctx.Callbacks.Register(nil)
	ctx.Callbacks.Register(nil)
	if !slices.Equal(calls, []string{"first", "second"}) {
		t.Fatalf("unexpected registrations %v", calls)
	}
}

func TestStandaloneCallbacks(t *testing.T) {
	h := &firstHandler{}
	var got []*firstHandler
	RegisterShared(nil, &ParseContext{}, h, func(_ *manta.Parser, players []*firstHandler) { got = players })
	if !slices.Equal(got, []*firstHandler{h}) {
		t.Fatal("expected immediate registration")
	}
}
