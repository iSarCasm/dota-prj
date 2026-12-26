package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"strings"

	"github.com/dotabuff/manta"
	"github.com/dotabuff/manta/dota"

	"dota2/internal/abilities"
	"dota2/internal/common"
	"dota2/internal/lasthits"
	"dota2/internal/mana"
	"dota2/internal/matchsummary"
	"dota2/internal/pt"
	"dota2/internal/strategic_states"
	"dota2/internal/timeandpauses"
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

	if err := os.MkdirAll(outputDir, 0755); err != nil {
		log.Fatalf("mkdir output dir: %v", err)
	}

	f, err := os.Open(replayPath)
	if err != nil {
		log.Fatalf("open replay: %v", err)
	}
	defer f.Close()

	p, err := manta.NewStreamParser(f)
	if err != nil {
		log.Fatalf("NewStreamParser: %v", err)
	}

	ctx := &common.ParseContext{
		MatchID:        matchID,
		OutputDir:      outputDir,
		TickInterval:   0.033333335,
		ReplayPath:     replayPath,
		PlayerIDToHero: make(map[uint32]common.HeroRef, 16),
	}

	// Common callbacks (must run first)
	views := make(map[string]*perspective)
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

	p.OnEntity(func(e *manta.Entity, op manta.EntityOp) error {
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

	clock := timeandpauses.NewHandler()
	if err := clock.Init(ctx); err != nil {
		log.Fatal(err)
	}
	clock.RegisterCallbacks(p, ctx)
	var casts []*abilities.Handler
	var hits []*lasthits.Handler
	for _, name := range heroes {
		player := *ctx // The player registry and clock are shared across perspectives.
		player.HeroName = name
		if multi {
			player.OutputDir = "" // Disable the single-player PT debug dump.
		}
		manaLog := mana.NewHandler(0, 15, clock)
		castLog := abilities.NewHandler(clock)
		hitLog := lasthits.NewHandler(clock)
		casts = append(casts, castLog)
		hits = append(hits, hitLog)
		view := &perspective{
			ctx: &player,
			handlers: []common.ReplayHandler{
				manaLog, castLog, strategic_states.NewHandler(clock), hitLog,
				matchsummary.NewHandler(clock), pt.NewHandler(castLog, manaLog),
			},
		}
		views[name] = view
		for _, h := range view.handlers {
			if err := h.Init(&player); err != nil {
				log.Fatal(err)
			}
			if h != castLog && h != hitLog {
				h.RegisterCallbacks(p, &player)
			}
		}
	}
	abilities.RegisterPlayers(p, casts)
	lasthits.RegisterPlayers(p, hits)

	if err := p.Start(); err != nil && err != io.EOF {
		log.Fatalf("parse error: %v", err)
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
	path, err := saveJsonOutput(out, matchID, outputDir)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("Parse complete: match_id=%s -> %s", matchID, path)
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

func saveJsonOutput(out map[string]interface{}, matchID string, outputDir string) (string, error) {
	jsonPath := filepath.Join(outputDir, matchID+"_output.json")
	var outFile *os.File
	outFile, err := os.Create(jsonPath)
	if err != nil {
		return "", fmt.Errorf("create output file: %v", err)
	}
	defer outFile.Close()
	enc := json.NewEncoder(outFile)
	enc.SetIndent("", "  ")
	if err := enc.Encode(out); err != nil {
		return "", fmt.Errorf("encode output: %v", err)
	}
	return jsonPath, nil
}
