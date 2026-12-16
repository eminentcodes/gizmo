package cards

import (
	"strconv"

	"gno.land/p/gizmo/arcade"
)

// Compact card encoding: code = suit*13 + rankIndex.
//   suit:      0 clubs, 1 diamonds, 2 hearts, 3 spades
//   rankIndex: 0..8 = 2..10, 9 = J, 10 = Q, 11 = K, 12 = A

const (
	DeckSize      = 52
	StatusPlayer  = "player"
	StatusDone    = "done"
	DetailNatural = "natural blackjack"
)

func CardSuit(card uint8) uint8 {
	return card / 13
}

func CardRankIndex(card uint8) uint8 {
	return card % 13
}

// CardPoints returns the blackjack value of one card, counting aces as 11.
func CardPoints(card uint8) int {
	r := card % 13
	if r <= 8 {
		return int(r) + 2
	}
	if r == 12 {
		return 11
	}
	return 10
}

// HandValue returns the best blackjack total: aces count 11 and soften to 1
// whenever the hand would otherwise bust.
func HandValue(cards []uint8) int {
	total := 0
	aces := 0
	for i := 0; i < len(cards); i++ {
		if cards[i]%13 == 12 {
			aces = aces + 1
		}
		total = total + CardPoints(cards[i])
	}
	for aces > 0 && total > 21 {
		total = total - 10
		aces = aces - 1
	}
	return total
}

// IsSoft reports whether an ace is currently counted as 11.
func IsSoft(cards []uint8) bool {
	hard := 0
	hasAce := false
	for i := 0; i < len(cards); i++ {
		if cards[i]%13 == 12 {
			hasAce = true
			hard = hard + 1
		} else {
			hard = hard + CardPoints(cards[i])
		}
	}
	return hasAce && hard+10 <= 21
}

// IsNatural reports a two-card 21.
func IsNatural(cards []uint8) bool {
	return len(cards) == 2 && HandValue(cards) == 21
}

var rankLabels = []string{"2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"}
var suitLabels = []string{"C", "D", "H", "S"}

func CardLabel(card uint8) string {
	if card >= 52 {
		return "?"
	}
	return rankLabels[card%13] + suitLabels[card/13]
}

func HandLabel(cards []uint8) string {
	out := ""
	for i := 0; i < len(cards); i++ {
		if i > 0 {
			out = out + " "
		}
		out = out + CardLabel(cards[i])
	}
	return out
}

// ---------------------------------------------------------------------------
// Provably fair deterministic shuffle
// ---------------------------------------------------------------------------

type prng struct {
	state uint64
}

// next is SplitMix64: a tiny, well-distributed 64-bit generator.
func (p *prng) next() uint64 {
	p.state = p.state + 0x9E3779B97F4A7C15
	z := p.state
	z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9
	z = (z ^ (z >> 27)) * 0x94D049BB133111EB
	return z ^ (z >> 31)
}

func (p *prng) intn(n int) int {
	return int(p.next() % uint64(n))
}

// ComputeSeed mixes the player's client seed, address, block height, block
// timestamp and a realm nonce into the 64-bit shuffle seed. The seed is
// stored with the hand and revealed when the round settles, so anyone can
// replay the Fisher-Yates shuffle to verify every card that was dealt.
func ComputeSeed(clientSeed, player string, height, unixNano, nonce int64) uint64 {
	payload := clientSeed + "|" + player + "|" +
		strconv.FormatInt(height, 10) + "|" +
		strconv.FormatInt(unixNano, 10) + "|" +
		strconv.FormatInt(nonce, 10)
	h := uint64(14695981039346656037)
	for i := 0; i < len(payload); i++ {
		h = h ^ uint64(payload[i])
		h = h * uint64(1099511628211)
	}
	if h == 0 {
		h = 1
	}
	return h
}

// NewShuffledDeck builds a fresh 52-card deck and shuffles it with
// SplitMix64 + Fisher-Yates. It is pure and deterministic: the same seed
// always yields the same deck.
func NewShuffledDeck(seed uint64) []uint8 {
	deck := make([]uint8, DeckSize)
	for i := 0; i < DeckSize; i++ {
		deck[i] = uint8(i)
	}
	p := prng{state: seed}
	for i := len(deck) - 1; i > 0; i-- {
		j := p.intn(i + 1)
		tmp := deck[i]
		deck[i] = deck[j]
		deck[j] = tmp
	}
	return deck
}

// SolveDeck replays a settled round's deck from its revealed seed.
func SolveDeck(seed uint64) []uint8 {
	return NewShuffledDeck(seed)
}

// PayoutFor returns the total coins returned to the player (stake included):
//
//	loss         -> 0
//	push         -> wager
//	standard win -> 2x wager
//	natural 21   -> 2.5x wager (rounded down to whole ugnot)
func PayoutFor(outcome string, wager int64, natural bool) int64 {
	if wager <= 0 {
		return 0
	}
	if outcome == arcade.OutcomePush {
		return wager
	}
	if outcome != arcade.OutcomeWin {
		return 0
	}
	if natural {
		return (wager * 5) / 2
	}
	return wager * 2
}
