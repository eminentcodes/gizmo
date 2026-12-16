package cards

import (
	"testing"

	"gno.land/p/gizmo/arcade"
)

func checkHand(t *testing.T, cs []uint8, want int) {
	if got := HandValue(cs); got != want {
		t.Fatalf("HandValue(%s) = %d, want %d", HandLabel(cs), got, want)
	}
}

func TestHandValue(t *testing.T) {
	// Suit 0 (clubs): rank 12=A, 11=K, 10=Q, 9=J, 8=10, 6=8, 4=6, 0=2.
	checkHand(t, []uint8{12, 0}, 13)      // A + 2 = soft 13
	checkHand(t, []uint8{12, 12}, 12)     // A + A = 12
	checkHand(t, []uint8{12, 12, 11}, 12) // A + A + K = 12
	checkHand(t, []uint8{12, 4}, 17)      // A + 6 = soft 17
	checkHand(t, []uint8{12, 4, 11}, 17)  // A + 6 + K = hard 17
	checkHand(t, []uint8{9, 11}, 20)      // J + K = 20
	checkHand(t, []uint8{12, 11}, 21)     // A + K = natural 21
	checkHand(t, []uint8{8, 8, 8}, 30)    // three tens bust
}

func TestSoftAndNatural(t *testing.T) {
	if !IsSoft([]uint8{12, 4}) {
		t.Fatalf("A+6 should be soft")
	}
	if IsSoft([]uint8{12, 4, 11}) {
		t.Fatalf("A+6+K should be hard")
	}
	if !IsNatural([]uint8{12, 11}) {
		t.Fatalf("A+K should be a natural")
	}
	if IsNatural([]uint8{7, 2, 9}) {
		t.Fatalf("three-card 21 is not a natural")
	}
}

func TestPayouts(t *testing.T) {
	if got := PayoutFor(arcade.OutcomeLoss, 1000000, false); got != 0 {
		t.Fatalf("loss payout = %d, want 0", got)
	}
	if got := PayoutFor(arcade.OutcomePush, 1000000, false); got != 1000000 {
		t.Fatalf("push payout = %d, want 1000000", got)
	}
	if got := PayoutFor(arcade.OutcomeWin, 1000000, false); got != 2000000 {
		t.Fatalf("win payout = %d, want 2000000", got)
	}
	if got := PayoutFor(arcade.OutcomeWin, 1000000, true); got != 2500000 {
		t.Fatalf("natural payout = %d, want 2500000", got)
	}
	if got := PayoutFor(arcade.OutcomeWin, 0, true); got != 0 {
		t.Fatalf("practice payout = %d, want 0", got)
	}
}

func TestShuffleDeterminism(t *testing.T) {
	a := NewShuffledDeck(42)
	b := SolveDeck(42)
	if len(a) != DeckSize || len(b) != DeckSize {
		t.Fatalf("deck size = %d/%d, want %d", len(a), len(b), DeckSize)
	}
	seen := make([]bool, DeckSize)
	for i := 0; i < DeckSize; i++ {
		if a[i] != b[i] {
			t.Fatalf("deck replay mismatch at %d: %d != %d", i, a[i], b[i])
		}
		if int(a[i]) >= DeckSize {
			t.Fatalf("card out of range: %d", a[i])
		}
		if seen[a[i]] {
			t.Fatalf("duplicate card in deck: %d", a[i])
		}
		seen[a[i]] = true
	}
	c := NewShuffledDeck(43)
	same := true
	for i := 0; i < DeckSize; i++ {
		if a[i] != c[i] {
			same = false
		}
	}
	if same {
		t.Fatalf("different seeds produced identical decks")
	}
}

func TestComputeSeed(t *testing.T) {
	s1 := ComputeSeed("alpha", "g1player", 100, 123456789, 1)
	s2 := ComputeSeed("alpha", "g1player", 100, 123456789, 1)
	if s1 != s2 {
		t.Fatalf("seed is not deterministic: %d != %d", s1, s2)
	}
	s3 := ComputeSeed("beta", "g1player", 100, 123456789, 1)
	if s1 == s3 {
		t.Fatalf("seed did not change with client seed")
	}
	if s1 == 0 {
		t.Fatalf("seed must be non-zero")
	}
}
