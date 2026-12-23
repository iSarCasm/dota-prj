package main

import "testing"

func TestParseRoster(t *testing.T) {
	roster, multi, err := parseRoster(`--roster={"0":"antimage","128":"skeleton_king"}`)
	if err != nil || !multi || roster["128"] != "skeleton_king" || roster["0"] != "antimage" {
		t.Fatalf("unexpected roster %v, multi %v, error %v", roster, multi, err)
	}
	for _, arg := range []string{`--roster={}`, `--roster={"0":"axe","1":"Axe"}`, `--roster={"0":""}`, `--roster=bad`} {
		if _, _, err := parseRoster(arg); err == nil {
			t.Errorf("accepted %s", arg)
		}
	}
	roster, multi, err = parseRoster("Anti-Mage")
	if err != nil || multi || roster["0"] != "Anti-Mage" {
		t.Fatal("single hero mode failed")
	}
}
