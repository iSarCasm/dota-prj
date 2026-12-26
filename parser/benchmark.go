package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"time"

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
	defer f.Close()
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
	r := bufio.NewReader(f)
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
	var heroes []string
	for _, player := range info.GetGameInfo().GetDota().GetPlayerInfo() {
		if name, ok := strings.CutPrefix(player.GetHeroName(), "npc_dota_hero_"); ok {
			heroes = append(heroes, name)
		}
	}
	if len(heroes) != 10 {
		return nil, fmt.Errorf("expected 10 heroes, found %d", len(heroes))
	}
	return heroes, nil
}

type benchCase struct {
	name, binary, selector string
	wall, cpu, peak        []float64
}

func benchmark(args []string) error {
	flags := flag.NewFlagSet("--benchmark", flag.ExitOnError)
	runs := flags.Int("runs", 3, "measured rounds after one warm-up")
	baseline := flags.String("baseline", "", "optional original single-hero parser executable")
	hero := flags.String("hero", "", "NPC token for single-hero runs (defaults to first hero)")
	flags.Usage = func() {
		fmt.Fprintln(os.Stderr, "Usage: dota2 --benchmark [options] replay.dem")
		flags.PrintDefaults()
	}
	flags.Parse(args)
	if flags.NArg() != 1 || *runs < 1 {
		flags.Usage()
		return fmt.Errorf("provide one replay and a positive run count")
	}
	path := flags.Arg(0)
	heroes, err := replayHeroes(path)
	if err != nil {
		return err
	}
	if *hero == "" {
		*hero = heroes[0]
	}
	if !slices.Contains(heroes, *hero) {
		return fmt.Errorf("choose a hero from %v", heroes)
	}
	roster := map[string]string{}
	for i, name := range heroes {
		roster[strconv.Itoa(i)] = name
	}
	raw, err := json.Marshal(roster)
	if err != nil {
		return err
	}
	selector := "--roster=" + string(raw)
	if _, _, err := parseRoster(selector); err != nil {
		return err
	}
	bin, err := os.Executable()
	if err != nil {
		return err
	}
	cases := []benchCase{}
	if *baseline != "" {
		cases = append(cases, benchCase{name: "original-1", binary: *baseline, selector: *hero})
	}
	cases = append(cases, benchCase{name: "current-1", binary: bin, selector: *hero}, benchCase{name: "current-10", binary: bin, selector: selector})
	dir, err := os.MkdirTemp("", "dota-benchmark-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	fmt.Printf("Replay %s, single hero %s, %d rounds after warm-up\n", filepath.Base(path), *hero, *runs)
	for round := 0; round <= *runs; round++ {
		// Rotate launch order to spread any first-run effects across modes.
		for i := range cases {
			c := &cases[(i+round)%len(cases)]
			if round == 0 {
				fmt.Printf("Warming up %s...\n", c.name)
			}
			cmd := exec.Command(c.binary, "benchmark", c.selector, path, dir)
			start := time.Now()
			if err := cmd.Run(); err != nil {
				if e, ok := err.(*exec.ExitError); ok {
					return fmt.Errorf("%s: %w\n%s", c.name, err, e.Stderr)
				}
				return err
			}
			wall := time.Since(start).Seconds()
			if round == 0 {
				continue
			}
			cpu := (cmd.ProcessState.UserTime() + cmd.ProcessState.SystemTime()).Seconds()
			peak := peakMiB(cmd.ProcessState)
			c.wall = append(c.wall, wall)
			c.cpu = append(c.cpu, cpu)
			c.peak = append(c.peak, peak)
			fmt.Printf("%d %-12s wall %.3fs CPU %.3fs peak %s\n", round, c.name, wall, cpu, formatPeak(peak))
		}
	}
	for _, c := range cases {
		fmt.Printf("median %-12s wall %.3fs CPU %.3fs peak %s\n", c.name, median(c.wall), median(c.cpu), formatPeak(median(c.peak)))
	}
	one, ten := cases[len(cases)-2], cases[len(cases)-1]
	fmt.Printf("10 heroes / 1 hero: %.2fx median wall time\n", median(ten.wall)/median(one.wall))
	return nil
}

func formatPeak(value float64) string {
	if math.IsNaN(value) {
		return "unavailable"
	}
	return fmt.Sprintf("%.1f MiB", value)
}

func median(values []float64) float64 {
	slices.Sort(values)
	n := len(values)
	return (values[(n-1)/2] + values[n/2]) / 2
}
