// Package timeandpauses converts replay ticks to pause-adjusted game time.
package timeandpauses

import (
	"dota2/internal/common"
	"log"
	"math"

	"github.com/dotabuff/manta"
)

// Replay timing defaults for a 30 Hz server.
const (
	TickRate     = float32(30)
	TickDuration = 1 / TickRate
)

const (
	preGameOffsetSeconds = float32(90)
	gameStartEpsilon     = float32(0.05)
)

// Interval is a single replay pause range [start, end].
type Interval struct {
	Start float32 `json:"start"`
	End   float32 `json:"end"`
}

// Handler implements common.ReplayHandler for pause tracking and time derivations.
type Handler struct {
	stopReplayAtTime  float32
	intervals         []Interval
	totalPauseTime    float32
	isPaused          bool
	currentPauseAt    float32
	currentTickTime   float32
	preGameStart      float32
	preGameStartTick  uint32
	gameStartTime     float32
	gameEndTime       float32
	isGameEnded       bool
	isGameplayStarted bool
	tickInterval      float32
	seenState         bool
}

// NewHandler creates a TimeAndPauses handler.
func NewHandler() *Handler {
	return NewHandlerWithStopTime(0)
}

// NewHandlerWithStopTime stops replay parsing after the specified game time.
func NewHandlerWithStopTime(stopReplayAtTime float32) *Handler {
	return &Handler{
		stopReplayAtTime: stopReplayAtTime,
		intervals:        make([]Interval, 0, 64),
		tickInterval:     TickDuration,
	}
}

// Init initializes the game clock.
func (h *Handler) Init(ctx *common.ParseContext) error {
	if ctx.TickInterval > 0 {
		h.tickInterval = ctx.TickInterval
	}
	return nil
}

// IsPaused reports whether replay is currently paused at the latest processed event.
func (h *Handler) IsPaused() bool {
	return h.isPaused
}

// Intervals returns all known pause intervals.
func (h *Handler) Intervals() []Interval {
	return h.intervals
}

// CurrentTickTime returns elapsed replay seconds including pauses.
func (h *Handler) CurrentTickTime() float32 {
	return h.currentTickTime
}

// PreGameStartTime returns the pregame timestamp from game rules.
func (h *Handler) PreGameStartTime() float32 {
	return h.preGameStart
}

// GameStartTime returns the expected start based on the pregame offset.
func (h *Handler) GameStartTime() float32 {
	return h.preGameStart + preGameOffsetSeconds
}

// GameEndTime returns the recorded game end timestamp.
func (h *Handler) GameEndTime() float32 {
	return h.gameEndTime
}

// IsGameEnded reports whether the game end timestamp has been observed.
func (h *Handler) IsGameEnded() bool {
	return h.isGameEnded
}

// IsGameplayStarted reports whether pre-game timing is calibrated (creeps-spawn clock is valid).
// Captain's Mode and similar lobbies can have a long draft before m_flPreGameStartTime becomes non-zero.
func (h *Handler) IsGameplayStarted() bool {
	return h.isGameplayStarted
}

// PauseTimeSoFar returns the total duration of completed pauses.
func (h *Handler) PauseTimeSoFar() float32 {
	return h.totalPauseTime
}

// CurrentGameTime returns pause-adjusted seconds relative to creep spawn.
func (h *Handler) CurrentGameTime() float32 {
	// CurrentTickTime is tickTime when we set the preGameStartTick. The preGameStartTime can be 165 but the tickTime will be 121 at that time
	// this is why we cant use the preGameStartTime directly, we use the preGameStartTick to calculate the game time
	return h.CurrentTickTime() - h.tickInterval*float32(h.preGameStartTick) - preGameOffsetSeconds - h.PauseTimeSoFar()
}

// LastTickGameTime returns game time one tick before the current tick.
func (h *Handler) LastTickGameTime() float32 {
	return h.CurrentGameTime() - TickDuration
}

// PauseDurationAtTick returns pause time accumulated by tick.
func (h *Handler) PauseDurationAtTick(tick uint32) float32 {
	tickTime := h.tickInterval * float32(tick)
	return h.pauseDurationAtTime(tickTime)
}

// GameTimeAtTick returns seconds since pregame excluding pauses.
func (h *Handler) GameTimeAtTick(tick uint32) float32 {
	tickTime := h.tickInterval * float32(tick)
	return tickTime - h.preGameStart - h.pauseDurationAtTime(tickTime)
}

func (h *Handler) pauseDurationAtTime(t float32) float32 {
	total := float32(0)
	for _, in := range h.intervals {
		if in.End <= t {
			total += in.End - in.Start
			continue
		}
		if in.Start < t {
			total += t - in.Start
		}
		break
	}
	if h.isPaused && t > h.currentPauseAt {
		total += t - h.currentPauseAt
	}
	return total
}

// RegisterCallbacks tracks entity updates for the game clock.
func (h *Handler) RegisterCallbacks(p *manta.Parser, ctx *common.ParseContext) {
	p.OnEntity(func(e *manta.Entity, _ manta.EntityOp) error {
		if e == nil || e.GetClassName() != "CDOTAGamerulesProxy" {
			return nil
		}

		if ctx.TickInterval > 0 && ctx.TickInterval != h.tickInterval {
			log.Printf("timeandpauses: tickInterval set to %.3f", ctx.TickInterval)
			h.tickInterval = ctx.TickInterval
		}

		entityTick := p.Tick
		entityTime := h.tickInterval * float32(entityTick)
		h.currentTickTime = entityTime

		if !h.isGameplayStarted {
			if v, ok := e.GetFloat32("m_flPreGameStartTime"); ok && v != 0 {
				h.preGameStart = v
				h.preGameStartTick = entityTick
				h.isGameplayStarted = true
				log.Printf("timeandpauses: preGameStartTime set to %.3f (current tick time: %.3f)", h.preGameStart, h.CurrentGameTime())
			} else if v, ok := e.GetFloat32("m_pGameRules.m_flPreGameStartTime"); ok && v != 0 {
				h.preGameStart = v
				h.preGameStartTick = entityTick
				h.isGameplayStarted = true
				log.Printf("timeandpauses: preGameStartTime set to %.3f (current tick time: %.3f)", h.preGameStart, h.CurrentGameTime())
			}
		}

		if h.isGameplayStarted && h.stopReplayAtTime != 0 && h.CurrentGameTime() > h.stopReplayAtTime {
			p.Stop()
			return nil
		}
		if h.gameStartTime == 0 {
			if v, ok := e.GetFloat32("m_flGameStartTime"); ok {
				if v != 0 {
					h.gameStartTime = v
					log.Printf("timeandpauses: gameStartTime set to %.3f (current tick time: %.3f)", h.gameStartTime, h.CurrentTickTime())
					if h.preGameStart != 0 {
						expected := h.preGameStart + preGameOffsetSeconds
						if float32(math.Abs(float64(h.gameStartTime-expected))) > gameStartEpsilon {
							log.Printf("WARNING timeandpauses: gameStartTime mismatch: got=%.3f expected=%.3f (preGameStartTime + %.0f)",
								h.gameStartTime, expected, preGameOffsetSeconds)
						}
					}
				}
			} else if v, ok := e.GetFloat32("m_pGameRules.m_flGameStartTime"); ok {
				if v != 0 {
					h.gameStartTime = v
					log.Printf("timeandpauses: gameStartTime set to %.3f (current tick time: %.3f)", h.gameStartTime, h.CurrentTickTime())
					if h.preGameStart != 0 {
						expected := h.preGameStart + preGameOffsetSeconds
						if float32(math.Abs(float64(h.gameStartTime-expected))) > gameStartEpsilon {
							log.Printf("WARNING timeandpauses: gameStartTime mismatch: got=%.3f expected=%.3f (preGameStartTime + %.0f)",
								h.gameStartTime, expected, preGameOffsetSeconds)
						}
					}
				}
			}
		}
		if !h.isGameEnded {
			if v, ok := e.GetFloat32("m_flGameEndTime"); ok {
				if v > 0 {
					h.gameEndTime = v
					h.isGameEnded = true
					log.Printf("timeandpauses: gameEndTime set to %.3f", h.gameEndTime)
				}
			} else if v, ok := e.GetFloat32("m_pGameRules.m_flGameEndTime"); ok {
				if v > 0 {
					h.gameEndTime = v
					h.isGameEnded = true
					log.Printf("timeandpauses: gameEndTime set to %.3f", h.gameEndTime)
				}
			}
		}

		paused, ok := e.GetBool("m_bGamePaused")
		if !ok {
			paused, ok = e.GetBool("m_pGameRules.m_bGamePaused")
		}
		if !ok {
			return nil
		}

		if !h.seenState {
			h.seenState = true
			h.isPaused = paused
			if paused {
				h.currentPauseAt = entityTime
			}
			return nil
		}

		if paused == h.isPaused {
			return nil
		}

		if paused {
			h.isPaused = true
			h.currentPauseAt = entityTime
			return nil
		}

		h.isPaused = false
		interval := Interval{Start: h.currentPauseAt, End: entityTime}
		h.intervals = append(h.intervals, interval)
		if interval.End > interval.Start {
			h.totalPauseTime += interval.End - interval.Start
		}
		return nil
	})
}

// Output returns the game clock for the replay report.
func (h *Handler) Output(_ *common.ParseContext) map[string]interface{} {
	intervals := make([]Interval, len(h.intervals))
	copy(intervals, h.intervals)

	totalPauseTime := h.totalPauseTime
	pauseTimeSoFar := h.PauseTimeSoFar()
	if h.isPaused && h.currentTickTime > h.currentPauseAt {
		intervals = append(intervals, Interval{
			Start: h.currentPauseAt,
			End:   h.currentTickTime,
		})
		totalPauseTime = pauseTimeSoFar
	}

	return map[string]interface{}{
		"timeAndPauses": map[string]interface{}{
			"currentTickTime":   h.CurrentTickTime(),
			"preGameStartTime":  h.PreGameStartTime(),
			"gameStartTime":     h.GameStartTime(),
			"gameEndTime":       h.GameEndTime(),
			"isGameEnded":       h.IsGameEnded(),
			"isGameplayStarted": h.IsGameplayStarted(),
			"pauseTimeSoFar":    pauseTimeSoFar,
			"currentGameTime":   h.CurrentGameTime(),
			"pauses": map[string]interface{}{
				"intervals":      intervals,
				"totalPauseTime": totalPauseTime,
			},
		},
	}
}
