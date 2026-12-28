// Command dota2 parses and benchmarks Dota 2 replays.
package main

import (
	"flag"
	"fmt"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"time"
)

type benchCase struct {
	name, binary, hero string
	wall, cpu, peak    []float64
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
	if err := flags.Parse(args); err != nil {
		return err
	}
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
	bin, err := os.Executable()
	if err != nil {
		return err
	}
	cases := []benchCase{}
	if *baseline != "" {
		cases = append(cases, benchCase{name: "original-1", binary: *baseline, hero: *hero})
	}
	cases = append(cases, benchCase{name: "current-1", binary: bin, hero: *hero}, benchCase{name: "current-10", binary: bin})
	dir, err := os.MkdirTemp("", "dota-benchmark-")
	if err != nil {
		return err
	}
	defer func() {
		if err := os.RemoveAll(dir); err != nil {
			fmt.Fprintln(os.Stderr, err)
		}
	}()
	fmt.Printf("Replay %s, single hero %s, %d rounds after warm-up\n", filepath.Base(path), *hero, *runs)
	for round := 0; round <= *runs; round++ {
		// Rotate launch order to spread any first-run effects across modes.
		for i := range cases {
			c := &cases[(i+round)%len(cases)]
			if err := c.run(path, dir, round); err != nil {
				return err
			}
		}
	}
	for _, c := range cases {
		fmt.Printf("median %-12s wall %.3fs CPU %.3fs peak %s\n", c.name, median(c.wall), median(c.cpu), formatPeak(median(c.peak)))
	}
	one, ten := cases[len(cases)-2], cases[len(cases)-1]
	fmt.Printf("10 heroes / 1 hero: %.2fx median wall time\n", median(ten.wall)/median(one.wall))
	return nil
}

func (c *benchCase) run(path, dir string, round int) error {
	if round == 0 {
		fmt.Printf("Warming up %s...\n", c.name)
	}
	args := []string{"benchmark"}
	if c.hero != "" {
		args = append(args, c.hero)
	}
	// The operator selects the baseline executable. Replay values are argv only.
	// nosemgrep: go.lang.security.audit.dangerous-exec-command.dangerous-exec-command
	cmd := exec.Command(c.binary, append(args, path, dir)...)
	start := time.Now()
	if err := cmd.Run(); err != nil {
		if e, ok := err.(*exec.ExitError); ok {
			return fmt.Errorf("%s: %w\n%s", c.name, err, e.Stderr)
		}
		return err
	}
	wall := time.Since(start).Seconds()
	if round == 0 {
		return nil
	}
	cpu := (cmd.ProcessState.UserTime() + cmd.ProcessState.SystemTime()).Seconds()
	peak := peakMiB(cmd.ProcessState)
	c.wall = append(c.wall, wall)
	c.cpu = append(c.cpu, cpu)
	c.peak = append(c.peak, peak)
	fmt.Printf("%d %-12s wall %.3fs CPU %.3fs peak %s\n", round, c.name, wall, cpu, formatPeak(peak))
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
