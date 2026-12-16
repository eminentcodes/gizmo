package arcade

import "testing"

func TestWinRateBps(t *testing.T) {
	if got := WinRateBps(0, 0); got != 0 {
		t.Fatalf("WinRateBps(0,0) = %d, want 0", got)
	}
	if got := WinRateBps(1, 4); got != 2500 {
		t.Fatalf("WinRateBps(1,4) = %d, want 2500", got)
	}
	if got := WinRateBps(2, 3); got != 6666 {
		t.Fatalf("WinRateBps(2,3) = %d, want 6666", got)
	}
}

func TestXPFor(t *testing.T) {
	// Practice rounds never earn XP.
	if got := XPFor(OutcomeWin, 0, true); got != 0 {
		t.Fatalf("practice XP = %d, want 0", got)
	}
	// Live loss: base 10 + 0 bonus below 1 GNO.
	if got := XPFor(OutcomeLoss, 500000, false); got != 10 {
		t.Fatalf("loss XP = %d, want 10", got)
	}
	// Live push: 10 + 5.
	if got := XPFor(OutcomePush, 500000, false); got != 15 {
		t.Fatalf("push XP = %d, want 15", got)
	}
	// Live win with 1 GNO wager: 10 + 25 + 1 bonus.
	if got := XPFor(OutcomeWin, 1000000, false); got != 36 {
		t.Fatalf("win XP = %d, want 36", got)
	}
	// Wager bonus is capped at +10 (100 GNO+).
	if got := XPFor(OutcomeWin, 500000000, false); got != 45 {
		t.Fatalf("capped win XP = %d, want 45", got)
	}
}
