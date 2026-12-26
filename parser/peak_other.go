//go:build !linux

package main

import (
	"math"
	"os"
)

func peakMiB(*os.ProcessState) float64 { return math.NaN() }
