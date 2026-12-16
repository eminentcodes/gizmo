// Gizmo Cards is the flagship on-chain Blackjack module of the Gizmo arcade.
// Rounds are fast, fully deterministic and settle in the same transaction:
// wins pay 2x (natural blackjack pays 2.5x) straight from the realm bank.
package cards

import (
	"chain"
	"chain/banker"
	"chain/runtime"
	"chain/runtime/unsafe"
	"strconv"
	"strings"
	"time"

	"gno.land/p/gizmo/arcade"
	"gno.land/p/nt/avl/v0"
	hub "gno.land/r/gizmo/hub"
)

const (
	GameID     = "cards"
	ModuleName = "On-Chain Blackjack"

	// Wager bounds in ugnot (1 GNO = 1_000_000 ugnot).
	MinWager int64 = 100000   // 0.1 GNO
	MaxWager int64 = 10000000 // 10 GNO

	MaxClientSeedLen = 64
)

var (
	admin          address
	houseBankroll  int64
	totalFunded    int64
	totalWithdrawn int64
	totalRounds    int64
	totalWagered   int64
	totalPaid      int64
	nonce          int64
	activeGames    avl.Tree // player address -> Game
	finished       avl.Tree // player address -> Game (last settled hand, full reveal)
)

// Game is one Blackjack hand. Deck is the undealt remainder; the top card
// is always the last element.
type Game struct {
	Player        address
	Wager         int64
	Practice      bool
	Seed          uint64
	ClientSeed    string
	Deck          []uint8
	Hand          []uint8
	Dealer        []uint8
	Status        string
	Outcome       string
	Payout        int64
	Detail        string
	StartedAt     int64
	StartedHeight int64
	SettledAt     int64
}

// HouseStats is the public table snapshot.
type HouseStats struct {
	Admin          address
	GameID         string
	HouseBankroll  int64
	MinWager       int64
	MaxWager       int64
	TotalRounds    int64
	TotalWagered   int64
	TotalPaid      int64
	TotalFunded    int64
	TotalWithdrawn int64
	ActiveTables   int
}

func init(cur realm) {
	// At deployment the previous realm is the publishing EOA.
	admin = cur.Previous().Address()
}

// Admin returns the address that may withdraw house liquidity.
func Admin() address {
	return admin
}

// ClaimAdmin bootstraps the admin when this realm is loaded without a
// publishing transaction (unit-test VMs). On-chain init always captures
// the deployer, so this path is unreachable in production.
func ClaimAdmin(cur realm) {
	if admin.String() != "" {
		panic("cards: admin already set")
	}
	admin = cur.Previous().Address()
}

func truncateSeed(seed string) string {
	seed = strings.TrimSpace(seed)
	if len(seed) > MaxClientSeedLen {
		seed = seed[:MaxClientSeedLen]
	}
	return seed
}

func popCard(deck []uint8) (uint8, []uint8) {
	n := len(deck)
	if n == 0 {
		panic("cards: deck exhausted")
	}
	return deck[n-1], deck[:n-1]
}

// StartGame deals a new hand. wager == 0 starts a free Practice round;
// wager > 0 requires the caller to attach exactly `wager` ugnot.
func StartGame(cur realm, wager int64, clientSeed string) {
	if !cur.Previous().IsUserCall() {
		panic("cards: only user transactions accepted")
	}
	player := cur.Previous().Address()
	playerKey := player.String()
	if activeGames.Get(playerKey) != nil {
		panic("cards: finish your active hand first")
	}
	if wager < 0 {
		panic("cards: wager cannot be negative")
	}
	practice := wager == 0
	sent := unsafe.OriginSend().AmountOf("ugnot")
	if practice {
		if sent != 0 {
			panic("cards: practice rounds take no wager")
		}
	} else {
		if wager < MinWager || wager > MaxWager {
			panic("cards: wager outside table limits")
		}
		if sent != wager {
			panic("cards: sent ugnot must equal the wager")
		}
		// Worst case is a natural blackjack: the house loses 1.5x the wager.
		if houseBankroll < (wager*3)/2 {
			panic("cards: house bankroll cannot cover this wager")
		}
	}

	seedClient := truncateSeed(clientSeed)
	now := time.Now()
	height := runtime.ChainHeight()
	nonce = nonce + 1
	seed := ComputeSeed(seedClient, playerKey, height, now.UnixNano(), nonce)
	deck := NewShuffledDeck(seed)

	// Deal player, dealer, player, dealer. The last dealer card is the hole card.
	c1 := deck[DeckSize-1]
	d1 := deck[DeckSize-2]
	c2 := deck[DeckSize-3]
	d2 := deck[DeckSize-4]
	deck = deck[:DeckSize-4]

	g := Game{
		Player:        player,
		Wager:         wager,
		Practice:      practice,
		Seed:          seed,
		ClientSeed:    seedClient,
		Deck:          deck,
		Hand:          []uint8{c1, c2},
		Dealer:        []uint8{d1, d2},
		Status:        StatusPlayer,
		StartedAt:     now.Unix(),
		StartedHeight: height,
	}

	if !practice {
		totalWagered = totalWagered + wager
	}

	playerNatural := IsNatural(g.Hand)
	dealerNatural := IsNatural(g.Dealer)
	if playerNatural && dealerNatural {
		settle(cur, g, arcade.OutcomePush, false, "both natural 21")
		return
	}
	if playerNatural {
		settle(cur, g, arcade.OutcomeWin, true, DetailNatural)
		return
	}
	if dealerNatural {
		settle(cur, g, arcade.OutcomeLoss, false, "dealer "+DetailNatural)
		return
	}

	activeGames.Set(playerKey, g)
	chain.Emit("cards_dealt", "player", playerKey, "wager", strconv.FormatInt(wager, 10))
}

// Hit draws one card for the player. Busts settle immediately; 21 auto-stands.
func Hit(cur realm) {
	if !cur.Previous().IsUserCall() {
		panic("cards: only user transactions accepted")
	}
	playerKey := cur.Previous().Address().String()
	val := activeGames.Get(playerKey)
	if val == nil {
		panic("cards: no active hand")
	}
	g := val.(Game)
	var card uint8
	card, g.Deck = popCard(g.Deck)
	g.Hand = append(g.Hand, card)
	total := HandValue(g.Hand)
	if total > 21 {
		settle(cur, g, arcade.OutcomeLoss, false, "bust with "+strconv.Itoa(total))
		return
	}
	if total == 21 {
		resolveDealer(cur, g)
		return
	}
	activeGames.Set(playerKey, g)
	chain.Emit("cards_hit", "player", playerKey, "total", strconv.Itoa(total))
}

// Stand ends the player's turn and lets the dealer play out the hand.
func Stand(cur realm) {
	if !cur.Previous().IsUserCall() {
		panic("cards: only user transactions accepted")
	}
	playerKey := cur.Previous().Address().String()
	val := activeGames.Get(playerKey)
	if val == nil {
		panic("cards: no active hand")
	}
	resolveDealer(cur, val.(Game))
}

// resolveDealer plays the dealer's hand (stands on all 17) and settles.
func resolveDealer(cur realm, g Game) {
	for HandValue(g.Dealer) < 17 {
		var card uint8
		card, g.Deck = popCard(g.Deck)
		g.Dealer = append(g.Dealer, card)
	}
	pt := HandValue(g.Hand)
	dt := HandValue(g.Dealer)
	if dt > 21 {
		settle(cur, g, arcade.OutcomeWin, false, "dealer busts with "+strconv.Itoa(dt))
		return
	}
	if pt > dt {
		settle(cur, g, arcade.OutcomeWin, false, "player "+strconv.Itoa(pt)+" beats dealer "+strconv.Itoa(dt))
		return
	}
	if pt < dt {
		settle(cur, g, arcade.OutcomeLoss, false, "dealer "+strconv.Itoa(dt)+" beats player "+strconv.Itoa(pt))
		return
	}
	settle(cur, g, arcade.OutcomePush, false, "push on "+strconv.Itoa(pt))
}

// settle pays the player through Gno's native banker, updates house
// liquidity, clears the active table and reports the outcome to the hub.
func settle(cur realm, g Game, outcome string, natural bool, detail string) {
	playerKey := g.Player.String()
	payout := PayoutFor(outcome, g.Wager, natural)

	if !g.Practice {
		if outcome == arcade.OutcomeWin {
			houseBankroll = houseBankroll - (payout - g.Wager)
		} else if outcome == arcade.OutcomeLoss {
			houseBankroll = houseBankroll + g.Wager
		}
		if payout > 0 {
			bnk := banker.NewBanker(banker.BankerTypeRealmSend, cur)
			bnk.SendCoins(cur.Address(), g.Player, chain.NewCoins(chain.NewCoin("ugnot", payout)))
		}
	}

	activeGames.Remove(playerKey)
	g.Status = StatusDone
	g.Outcome = outcome
	g.Payout = payout
	g.Detail = detail
	g.SettledAt = time.Now().Unix()
	finished.Set(playerKey, g)
	totalRounds = totalRounds + 1
	totalPaid = totalPaid + payout

	rec := arcade.MatchRecord{
		Player:  g.Player,
		Outcome: outcome,
		Wager:   g.Wager,
		Payout:  payout,
		Detail:  detail,
	}
	hub.RecordMatch(cross(cur), rec)

	chain.Emit("cards_settled",
		"player", playerKey,
		"outcome", outcome,
		"payout", strconv.FormatInt(payout, 10),
		"detail", detail,
	)
}

// FundHouse tops up the house bankroll with ugnot attached to the call.
func FundHouse(cur realm) {
	if !cur.Previous().IsUserCall() {
		panic("cards: only user transactions accepted")
	}
	sent := unsafe.OriginSend().AmountOf("ugnot")
	if sent <= 0 {
		panic("cards: attach ugnot to fund the house")
	}
	houseBankroll = houseBankroll + sent
	totalFunded = totalFunded + sent
	chain.Emit("house_funded",
		"from", cur.Previous().Address().String(),
		"amount", strconv.FormatInt(sent, 10),
	)
}

// WithdrawHouse lets the admin withdraw unlocked house liquidity.
func WithdrawHouse(cur realm, amount int64) {
	caller := cur.Previous().Address()
	if caller != admin {
		panic("cards: admin only")
	}
	if amount <= 0 {
		panic("cards: amount must be positive")
	}
	if amount > houseBankroll {
		panic("cards: amount exceeds house bankroll")
	}
	houseBankroll = houseBankroll - amount
	totalWithdrawn = totalWithdrawn + amount
	bnk := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	bnk.SendCoins(cur.Address(), caller, chain.NewCoins(chain.NewCoin("ugnot", amount)))
	chain.Emit("house_withdrawn", "to", caller.String(), "amount", strconv.FormatInt(amount, 10))
}

// GetHouse returns the current table snapshot.
func GetHouse() HouseStats {
	return HouseStats{
		Admin:          admin,
		GameID:         GameID,
		HouseBankroll:  houseBankroll,
		MinWager:       MinWager,
		MaxWager:       MaxWager,
		TotalRounds:    totalRounds,
		TotalWagered:   totalWagered,
		TotalPaid:      totalPaid,
		TotalFunded:    totalFunded,
		TotalWithdrawn: totalWithdrawn,
		ActiveTables:   activeGames.Size(),
	}
}
