package main

import "testing"

func TestMedian(t *testing.T) {
	if median([]float64{9, 1, 4}) != 4 || median([]float64{7, 1, 4, 2}) != 3 {
		t.Fatal("unexpected median")
	}
}
