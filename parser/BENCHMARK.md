# Comparing one hero with ten

From the repository root, run the Linux binary on a completed, decompressed 5v5 replay.

```sh
./parser/dota2 --benchmark dota-web/storage/replays/8915936762.dem
```

The parser reads all ten heroes from the replay footer. The first hero is the default for single-player runs. To compare with a previous build, save that executable before rebuilding.

```sh
cp parser/dota2 /tmp/dota-before
(cd parser && go build -o dota2 .)
./parser/dota2 --benchmark --runs 5 --hero windrunner --baseline /tmp/dota-before dota-web/storage/replays/8915936762.dem
```

Each mode gets one untimed warm-up and three measured runs by default. The order rotates each round. Each run starts a fresh process and writes reports to a temporary directory. The timer includes startup, replay decoding and output. The ten-hero process also reads the replay footer to discover its heroes. Both modes write only the JSON report.

Compare median wall time for latency, total user and system CPU seconds for processor cost, and peak resident memory in MiB on Linux. The ratio compares the current ten-hero pass to the current single-hero pass. The optional baseline runs only the selected hero.

## Reference run

Replay `8915936762.dem`, Windrunner, Linux, Go 1.26.8, three measured rounds. The single-hero runs in this historical comparison included the Power Treads debug dump. The original build used commit `87370a0`. The current modes used the parsing logic from `9735503`.

| Mode | Median wall (s) | Median CPU (s) | Median peak RSS (MiB) |
| --- | ---: | ---: | ---: |
| Original, one hero | 13.651 | 20.502 | 56.0 |
| Current, one hero | 0.824 | 1.052 | 53.7 |
| Current, ten heroes | 2.082 | 3.586 | 68.5 |

On this replay, ten heroes took 2.53 times the wall time of one hero in the current parser. The comparison with the original includes all parser changes between the two commits.

## Go file guide

Normal multi-hero parsing and the benchmark both use [replay.go](replay.go). It reads the hero list directly from the replay footer so the parser can set up every hero before decoding the match once.

| File | Purpose |
| --- | --- |
| [benchmark.go](benchmark.go) | Runs each mode in a fresh process and compares median elapsed time, CPU time, and peak memory. |
| [peak_linux.go](peak_linux.go) | Reads the child process’s peak resident memory and converts KiB to MiB. |
| [peak_other.go](peak_other.go) | Reports memory as unavailable on other platforms so timing still works. |
| [benchmark_test.go](benchmark_test.go) | Checks median calculations for odd and even run counts. |
| [main_test.go](main_test.go) | Tests hero discovery with compressed, uncompressed, and truncated replay footers. |

Go selects the memory helper at build time. The `_linux.go` suffix limits the Linux system calls to Linux builds. The `!linux` build constraint selects the fallback everywhere else.
