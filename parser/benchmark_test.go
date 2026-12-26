package main

import (
	"encoding/binary"
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/dotabuff/manta/dota"
	"github.com/golang/snappy"
	"google.golang.org/protobuf/proto"
)

func TestReplayHeroes(t *testing.T) {
	game := &dota.CGameInfo_CDotaGameInfo{}
	for i := 0; i < 10; i++ {
		game.PlayerInfo = append(game.PlayerInfo, &dota.CGameInfo_CDotaGameInfo_CPlayerInfo{HeroName: proto.String(fmt.Sprintf("npc_dota_hero_test_%d", i))})
	}
	raw, err := proto.Marshal(&dota.CDemoFileInfo{GameInfo: &dota.CGameInfo{Dota: game}})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), "match.dem")
	for _, compressed := range []bool{false, true} {
		data := raw
		cmd := dota.EDemoCommands_DEM_FileInfo
		if compressed {
			data = snappy.Encode(nil, raw)
			cmd |= dota.EDemoCommands_DEM_IsCompressed
		}
		buf := binary.LittleEndian.AppendUint32([]byte("PBDEMS2\x00"), 16)
		buf = append(buf, 0, 0, 0, 0)
		buf = binary.AppendUvarint(buf, uint64(cmd))
		buf = binary.AppendUvarint(buf, 5000)
		buf = binary.AppendUvarint(buf, uint64(len(data)))
		if err := os.WriteFile(path, append(buf, data...), 0600); err != nil {
			t.Fatal(err)
		}
		heroes, err := replayHeroes(path)
		if err != nil || len(heroes) != 10 || heroes[0] != "test_0" || heroes[9] != "test_9" {
			t.Fatalf("compressed=%t: %v %v", compressed, heroes, err)
		}
		if err := os.Truncate(path, int64(len(buf))); err != nil {
			t.Fatal(err)
		}
		if _, err := replayHeroes(path); err == nil {
			t.Fatal("accepted a truncated replay")
		}
	}
}

func TestMedian(t *testing.T) {
	if median([]float64{9, 1, 4}) != 4 || median([]float64{7, 1, 4, 2}) != 3 {
		t.Fatal("unexpected median")
	}
}
