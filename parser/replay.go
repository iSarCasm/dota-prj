package main

import (
	"bufio"
	"dota2/internal/common"
	"encoding/binary"
	"fmt"
	"io"
	"os"
	"strings"

	"github.com/dotabuff/manta/dota"
	"github.com/golang/snappy"
	"google.golang.org/protobuf/proto"
)

// Read the replay footer directly so roster discovery doesn't require a parse.
func replayHeroes(path string) ([]string, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer func() { _ = f.Close() }()
	var header [12]byte
	if _, err = io.ReadFull(f, header[:]); err != nil {
		return nil, err
	}
	if string(header[:8]) != "PBDEMS2\x00" {
		return nil, fmt.Errorf("expected an uncompressed Source 2 .dem file")
	}
	offset := binary.LittleEndian.Uint32(header[8:])
	if _, err = f.Seek(int64(offset), io.SeekStart); err != nil {
		return nil, err
	}
	return readReplayFooter(bufio.NewReader(f))
}

func readReplayFooter(r *bufio.Reader) ([]string, error) {
	cmd, err := binary.ReadUvarint(r)
	const compressed = uint64(dota.EDemoCommands_DEM_IsCompressed)
	if err != nil || cmd&^compressed != uint64(dota.EDemoCommands_DEM_FileInfo) {
		return nil, fmt.Errorf("missing replay file info")
	}
	// Skip the tick preceding the payload size.
	if _, err = binary.ReadUvarint(r); err != nil {
		return nil, err
	}
	n, err := binary.ReadUvarint(r)
	const limit = 8 << 20
	if err != nil || n > limit {
		return nil, fmt.Errorf("invalid replay footer size")
	}
	data := make([]byte, n)
	if _, err = io.ReadFull(r, data); err != nil {
		return nil, err
	}
	if cmd&compressed != 0 {
		if size, err := snappy.DecodedLen(data); err != nil || size > limit {
			return nil, fmt.Errorf("invalid compressed replay footer")
		}
		data, err = snappy.Decode(nil, data)
		if err != nil {
			return nil, err
		}
	}
	var info dota.CDemoFileInfo
	if err := proto.Unmarshal(data, &info); err != nil {
		return nil, err
	}
	return heroesFromInfo(&info)
}

func heroesFromInfo(info *dota.CDemoFileInfo) ([]string, error) {
	var heroes []string
	seen := map[string]bool{}
	for _, player := range info.GetGameInfo().GetDota().GetPlayerInfo() {
		if name, ok := strings.CutPrefix(player.GetHeroName(), "npc_dota_hero_"); ok {
			class := common.HeroNameToClass(name)
			if class == "" || seen[class] {
				return nil, fmt.Errorf("invalid or duplicate replay hero %q", name)
			}
			seen[class] = true
			heroes = append(heroes, name)
		}
	}
	if len(heroes) != 10 {
		return nil, fmt.Errorf("expected 10 heroes, found %d", len(heroes))
	}
	return heroes, nil
}
