package main

import (
	"dota2/internal/abilities"
	"dota2/internal/common"
	"dota2/internal/lasthits"
	"dota2/internal/mana"
	"dota2/internal/matchsummary"
	"dota2/internal/pt"
	"dota2/internal/strategic_states"
	"dota2/internal/timeandpauses"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"strings"

	"github.com/dotabuff/manta"
	"github.com/dotabuff/manta/dota"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--benchmark" {
		if err := benchmark(os.Args[2:]); err != nil {
			log.Fatal(err)
		}
		return
	}
	multi := len(os.Args) == 4
	if !multi && (len(os.Args) != 5 || strings.HasPrefix(os.Args[2], "--")) {
		log.Fatalf("usage: %s <match_id> [hero_name] <replay_path> <output_dir>", os.Args[0])
	}
	matchID := os.Args[1]
	replayPath, outputDir := os.Args[len(os.Args)-2], os.Args[len(os.Args)-1]
	heroes := []string{os.Args[2]}
	if multi {
		var err error
		heroes, err = replayHeroes(replayPath)
		if err != nil {
			log.Fatal(err)
		}
	}

	if err := os.MkdirAll(outputDir, 0o755); err != nil {
		log.Fatalf("mkdir output dir: %v", err)
	}

	if err := parseMatch(matchID, replayPath, outputDir, heroes, multi); err != nil {
		log.Fatal(err)
	}
}

func parseMatch(matchID, replayPath, outputDir string, heroes []string, multi bool) error {
	f, err := os.Open(replayPath)
	if err != nil {
		return fmt.Errorf("open replay: %w", err)
	}
	defer func() { _ = f.Close() }()

	p, err := manta.NewStreamParser(f)
	if err != nil {
		return fmt.Errorf("NewStreamParser: %w", err)
	}

	ctx := &common.ParseContext{
		MatchID:        matchID,
		TickInterval:   0.033333335,
		ReplayPath:     replayPath,
		PlayerIDToHero: make(map[uint32]common.HeroRef, 16),
	}

	// Common callbacks (must run first)
	views := make(map[string]*perspective)
	registerMetadata(p, ctx, views)
	clock, err := registerHandlers(p, ctx, views, heroes)
	if err != nil {
		return err
	}
	if err := p.Start(); err != nil && err != io.EOF {
		return fmt.Errorf("parse error: %w", err)
	}

	shared := clock.Output(ctx)
	reports := make(map[string]map[string]any)
	for name, view := range views {
		reports[name] = view.output(shared)
	}
	out := map[string]any{"perspectives": reports}
	if !multi {
		out = reports[heroes[0]]
	}
	path, err := saveJSONOutput(out, matchID, outputDir)
	if err != nil {
		return fmt.Errorf("save report: %w", err)
	}
	log.Printf("Parse complete: match_id=%s -> %s", matchID, path)
	return nil
}

func registerMetadata(p *manta.Parser, ctx *common.ParseContext, views map[string]*perspective) {
	p.Callbacks.OnCSVCMsg_ServerInfo(func(m *dota.CSVCMsg_ServerInfo) error {
		if ti := m.GetTickInterval(); ti > 0 {
			for _, view := range views {
				view.ctx.TickInterval = ti
			}
			ctx.TickInterval = ti
			log.Printf("Tick interval: %f", ti)
		}
		return nil
	})

	p.OnEntity(func(e *manta.Entity, _ manta.EntityOp) error {
		if e == nil {
			return nil
		}
		cn := e.GetClassName()

		if strings.HasPrefix(cn, "CDOTA_Unit_Hero_") {
			if pid, ok := e.GetUint32("m_iPlayerID"); ok {
				ctx.PlayerIDToHero[pid] = common.HeroRef{ClassName: cn, EntityIdx: uint32(e.GetIndex())}
			}
		}
		return nil
	})
}

func registerHandlers(p *manta.Parser, ctx *common.ParseContext, views map[string]*perspective, heroes []string) (*timeandpauses.Handler, error) {
	clock := timeandpauses.NewHandler()
	if err := clock.Init(ctx); err != nil {
		return nil, fmt.Errorf("initialize clock: %w", err)
	}
	clock.RegisterCallbacks(p, ctx)
	ctx.Callbacks = &common.CallbackGroups{}
	for _, name := range heroes {
		player := *ctx // The player registry and clock are shared across perspectives.
		player.HeroName = name
		manaLog := mana.NewHandler(0, 15, clock)
		castLog := abilities.NewHandler(clock)
		view := &perspective{
			ctx: &player,
			handlers: []common.ReplayHandler{
				manaLog, castLog, strategic_states.NewHandler(clock), lasthits.NewHandler(clock),
				matchsummary.NewHandler(clock), pt.NewHandler(castLog, manaLog),
			},
		}
		views[name] = view
		for _, h := range view.handlers {
			if err := h.Init(&player); err != nil {
				return nil, fmt.Errorf("initialize %T for %s: %w", h, name, err)
			}
			h.RegisterCallbacks(p, &player)
		}
	}
	ctx.Callbacks.Register(p)

	return clock, nil
}

type perspective struct {
	ctx      *common.ParseContext
	handlers []common.ReplayHandler
}

func (v *perspective) output(shared map[string]any) map[string]any {
	ctx := v.ctx
	out := map[string]interface{}{
		"heroName": ctx.HeroName,
	}
	for k, v := range shared {
		out[k] = v
	}
	var insights []common.Insight
	for _, h := range v.handlers {
		for k, v := range h.Output(ctx) {
			if k == "insights" {
				if arr, ok := v.([]common.Insight); ok {
					insights = append(insights, arr...)
				}
			} else {
				out[k] = v
			}
		}
	}
	out["insights"] = insights

	return out
}

func saveJSONOutput(out map[string]interface{}, matchID string, outputDir string) (string, error) {
	jsonPath := filepath.Join(outputDir, matchID+"_output.json")
	outFile, err := os.Create(jsonPath)
	if err != nil {
		return "", fmt.Errorf("create output file: %w", err)
	}

	enc := json.NewEncoder(outFile)
	enc.SetIndent("", "  ")
	err = enc.Encode(out)
	closeErr := outFile.Close()
	if err != nil {
		return "", fmt.Errorf("encode output: %w", err)
	}
	return jsonPath, closeErr
}
