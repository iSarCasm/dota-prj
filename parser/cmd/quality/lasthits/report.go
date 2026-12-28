package main

import (
	"dota2/internal/lasthits"
	"fmt"
	"io"
	"sort"
	"strings"
	"time"
)

func evaluateCase(c qualityCase, misses []lasthits.Event) caseResult {
	matched := eventsInWindow(misses, c.From, c.To, c.CreepContains)
	gotMiss := len(matched) > 0

	var pass bool
	var detail string
	switch {
	case c.ExpectMiss && gotMiss:
		pass = true
		detail = fmt.Sprintf("miss @ %s on %s", formatGameClock(matched[0].Timestamp), shortCreepName(matched[0].CreepName))
	case c.ExpectMiss && !gotMiss:
		pass = false
		detail = "expected miss in window — none found"
	case !c.ExpectMiss && !gotMiss:
		pass = true
		detail = "no miss in window"
	default:
		pass = false
		parts := make([]string, len(matched))
		for i, e := range matched {
			parts[i] = fmt.Sprintf("%s @ %s", shortCreepName(e.CreepName), formatGameClock(e.Timestamp))
		}
		detail = "unexpected miss: " + strings.Join(parts, ", ")
	}
	return caseResult{Case: c, Pass: pass, Detail: detail}
}

func eventsInWindow(events []lasthits.Event, from, to float32, creepContains string) []lasthits.Event {
	var matched []lasthits.Event
	for _, e := range events {
		if e.Timestamp < from || e.Timestamp > to {
			continue
		}
		if creepContains != "" && !strings.Contains(e.CreepName, creepContains) {
			continue
		}
		matched = append(matched, e)
	}
	return matched
}

func formatGameClock(seconds float32) string {
	m := int(seconds) / 60
	s := seconds - float32(m*60)
	return fmt.Sprintf("%d:%05.2f", m, s)
}

func shortCreepName(name string) string {
	return strings.TrimPrefix(name, "npc_dota_creep_")
}

func formatTags(tags []CaseTag) string {
	if len(tags) == 0 {
		return "—"
	}
	parts := make([]string, len(tags))
	for i, t := range tags {
		parts[i] = string(t)
	}
	return strings.Join(parts, ", ")
}

func expectedLabel(expectMiss bool) string {
	if expectMiss {
		return "should miss"
	}
	return "should not miss"
}

func formatWindow(from, to float32) string {
	return formatGameClock(from) + "-" + formatGameClock(to)
}

func writeReport(w io.Writer, results []caseResult, elapsed time.Duration) error {
	var buf []byte
	const width = 78

	buf = fmt.Appendln(buf, strings.Repeat("=", width))
	buf = fmt.Appendln(buf, "  Missed Last-Hit Quality Report")
	buf = fmt.Appendln(buf, strings.Repeat("=", width))
	buf = fmt.Appendln(buf)

	for _, r := range results {
		c := r.Case
		if r.Pass {
			buf = fmt.Appendf(buf, "  ✓  %s  %s  %s\n",
				c.ReplayHero.Replay.ID, c.ReplayHero.Hero, formatWindow(c.From, c.To))
			continue
		}

		mark := "✗ FN"
		if !c.ExpectMiss {
			mark = "✗ FP"
		}
		buf = fmt.Appendf(buf, "  %s  %s\n", mark, c.Label)
		buf = fmt.Appendf(buf, "       replay: %s   skill: %s   hero: %s   role: %s   tags: %s\n",
			c.ReplayHero.Replay.ID, c.ReplayHero.Replay.SkillLevel.Label(),
			c.ReplayHero.Hero, c.ReplayHero.Role.Label(), formatTags(c.Tags))
		if c.Description != "" {
			buf = fmt.Appendf(buf, "       %s\n", c.Description)
		}
		buf = fmt.Appendf(buf, "       window: %s   target: %s\n", formatWindow(c.From, c.To), c.CreepContains)
		buf = fmt.Appendf(buf, "       expect: %-16s  actual: %s\n", expectedLabel(c.ExpectMiss), r.Detail)
		buf = fmt.Appendln(buf)
	}

	buf = appendSummary(buf, results, elapsed)
	_, err := w.Write(buf)
	return err
}

func appendSummary(buf []byte, results []caseResult, elapsed time.Duration) []byte {
	const width = 78
	totals, groupBuckets, tagBuckets, tagPairBuckets, skillBuckets := summarize(results)

	buf = fmt.Appendln(buf, strings.Repeat("=", width))
	buf = fmt.Appendln(buf, "  Summary")
	buf = fmt.Appendln(buf, strings.Repeat("-", width))
	buf = fmt.Appendln(buf, "  By replay and hero:")
	for _, line := range formatGroupLines(groupBuckets) {
		buf = fmt.Appendf(buf, "    %s\n", line)
	}
	buf = fmt.Appendln(buf)
	buf = fmt.Appendln(buf, "  By skill:")
	for _, line := range formatSkillLines(skillBuckets) {
		buf = fmt.Appendf(buf, "    %s\n", line)
	}
	buf = fmt.Appendln(buf)
	buf = fmt.Appendln(buf, "  By role and tag:")
	for _, line := range formatTagBucketLines(tagBuckets) {
		buf = fmt.Appendf(buf, "    %s\n", line)
	}
	buf = fmt.Appendln(buf)
	buf = fmt.Appendln(buf, "  By role and tag pair:")
	for _, line := range formatTagPairBucketLines(tagPairBuckets) {
		buf = fmt.Appendf(buf, "    %s\n", line)
	}
	buf = fmt.Appendln(buf)
	buf = fmt.Appendf(buf, "  Total cases passed: %d/%d\n", totals.Passed, totals.Total)
	buf = fmt.Appendf(buf, "  False positives:    %d  (unexpected miss)\n", totals.FP)
	buf = fmt.Appendf(buf, "  False negatives:    %d  (expected miss not found)\n", totals.FN)
	if acc, ok := totals.accuracy(); ok {
		buf = fmt.Appendf(buf, "  Accuracy:           %.1f%%\n", acc*100)
	}
	if fpr, ok := totals.fpr(); ok {
		buf = fmt.Appendf(buf, "  FPR:                %.1f%%\n", fpr*100)
	} else {
		buf = fmt.Appendln(buf, "  FPR:                n/a")
	}
	if fnr, ok := totals.fnr(); ok {
		buf = fmt.Appendf(buf, "  FNR:                %.1f%%\n", fnr*100)
	} else {
		buf = fmt.Appendln(buf, "  FNR:                n/a")
	}
	if tpr, ok := totals.tpr(); ok {
		buf = fmt.Appendf(buf, "  TPR:                %.1f%%\n", tpr*100)
	} else {
		buf = fmt.Appendln(buf, "  TPR:                n/a")
	}
	buf = fmt.Appendf(buf, "  Elapsed:            %s\n", elapsed.Round(time.Millisecond))
	buf = fmt.Appendln(buf, strings.Repeat("=", width))
	return buf
}

func addResult(stat bucketStat, r caseResult) bucketStat {
	stat.Total++
	if r.Pass {
		stat.Passed++
		if r.Case.ExpectMiss {
			stat.TP++
		} else {
			stat.TN++
		}
		return stat
	}
	if r.Case.ExpectMiss {
		stat.FN++
	} else {
		stat.FP++
	}
	return stat
}

var reportTagPairs = []struct {
	Label string
	Tags  []CaseTag
}{
	{Label: "auto-attack / too-early", Tags: []CaseTag{TagAutoAttack, TagTooEarly}},
	{Label: "spell / too-early", Tags: []CaseTag{TagSpell, TagTooEarly}},
}

func hasAllTags(tags []CaseTag, required ...CaseTag) bool {
	for _, req := range required {
		found := false
		for _, tag := range tags {
			if tag == req {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}
	return true
}

func summarize(results []caseResult) (bucketStat, map[*ReplayHero]bucketStat, map[bucketKey]bucketStat, map[tagPairKey]bucketStat, map[SkillLevel]bucketStat) {
	var totals bucketStat
	groupBuckets := make(map[*ReplayHero]bucketStat)
	tagBuckets := make(map[bucketKey]bucketStat)
	tagPairBuckets := make(map[tagPairKey]bucketStat)
	skillBuckets := make(map[SkillLevel]bucketStat)
	for _, r := range results {
		totals = addResult(totals, r)

		rh := r.Case.ReplayHero
		groupBuckets[rh] = addResult(groupBuckets[rh], r)
		skillBuckets[rh.Replay.SkillLevel] = addResult(skillBuckets[rh.Replay.SkillLevel], r)

		for _, tag := range r.Case.Tags {
			key := bucketKey{Role: rh.Role, Tag: tag}
			tagBuckets[key] = addResult(tagBuckets[key], r)
		}

		for _, pair := range reportTagPairs {
			if !hasAllTags(r.Case.Tags, pair.Tags...) {
				continue
			}
			key := tagPairKey{Role: rh.Role, Label: pair.Label}
			tagPairBuckets[key] = addResult(tagPairBuckets[key], r)
		}
	}
	return totals, groupBuckets, tagBuckets, tagPairBuckets, skillBuckets
}

func formatGroupLines(buckets map[*ReplayHero]bucketStat) []string {
	keys := make([]*ReplayHero, 0, len(buckets))
	for k := range buckets {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if keys[i].Replay.ID != keys[j].Replay.ID {
			return keys[i].Replay.ID < keys[j].Replay.ID
		}
		return keys[i].Hero < keys[j].Hero
	})

	lines := make([]string, len(keys))
	for i, k := range keys {
		stat := buckets[k]
		lines[i] = fmt.Sprintf("%s / %s: %d/%d passed",
			k.Replay.ID, k.Hero, stat.Passed, stat.Total)
	}
	return lines
}

func formatSkillLines(buckets map[SkillLevel]bucketStat) []string {
	keys := make([]SkillLevel, 0, len(buckets))
	for k := range buckets {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		return keys[i].order() < keys[j].order()
	})

	lines := make([]string, len(keys))
	for i, k := range keys {
		stat := buckets[k]
		lines[i] = fmt.Sprintf("%s: %d/%d passed", k.Label(), stat.Passed, stat.Total)
	}
	return lines
}

func formatTagPairBucketLines(buckets map[tagPairKey]bucketStat) []string {
	keys := make([]tagPairKey, 0, len(buckets))
	for k := range buckets {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if keys[i].Role != keys[j].Role {
			return keys[i].Role < keys[j].Role
		}
		return keys[i].Label < keys[j].Label
	})

	lines := make([]string, len(keys))
	for i, k := range keys {
		stat := buckets[k]
		lines[i] = fmt.Sprintf("%s / %s: %d/%d passed",
			k.Role.Label(), k.Label, stat.Passed, stat.Total)
	}
	return lines
}

func formatTagBucketLines(buckets map[bucketKey]bucketStat) []string {
	keys := make([]bucketKey, 0, len(buckets))
	for k := range buckets {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if keys[i].Role != keys[j].Role {
			return keys[i].Role < keys[j].Role
		}
		return keys[i].Tag < keys[j].Tag
	})

	lines := make([]string, len(keys))
	for i, k := range keys {
		stat := buckets[k]
		lines[i] = fmt.Sprintf("%s / %s: %d/%d passed",
			k.Role.Label(), k.Tag, stat.Passed, stat.Total)
	}
	return lines
}
