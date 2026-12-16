package cards

import (
	"chain"
	"chain/banker"
	"chain/runtime"
	"strconv"
	"strings"
	"testing"
	"time"

	"gno.land/p/gizmo/arcade"
	"gno.land/p/nt/testutils/v0"
	hub "gno.land/r/gizmo/hub"
)

func cardsAddr() address {
	return chain.PackageAddress("gno.land/r/gizmo/cards")
}

func expectAbort(t *testing.T, rlm realm, fn func(realm)) {
	r := revive(func() { fn(cross(rlm)) })
	if r == nil {
		t.Fatalf("expected abort, got none")
	}
}

func ensureRegistered(cur realm, t *testing.T) {
	if hub.Admin().String() == "" {
		testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("gizmo-admin")))
		hub.ClaimAdmin(cross(cur))
	}
	testing.SetRealm(testing.NewUserRealm(hub.Admin()))
	if _, ok := hub.GetGame(GameID); !ok {
		hub.RegisterGame(cross(cur), arcade.GameInfo{
			ID:         GameID,
			Slug:       "cards",
			Name:       ModuleName,
			ModulePath: "gno.land/r/gizmo/cards",
			Category:   "cards",
			MinWager:   MinWager,
			MaxWager:   MaxWager,
		})
	}
}

func fundHouse(cur realm, funder address, amount int64) {
	testing.IssueCoins(cardsAddr(), chain.Coins{chain.NewCoin("ugnot", amount)})
	testing.SetRealm(testing.NewUserRealm(funder))
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", amount)})
	FundHouse(cross(cur))
	testing.SetOriginSend(chain.Coins{})
}

// findNaturalSeed searches client seeds until the deterministic shuffle deals
// the player a natural blackjack against a non-natural dealer (used to test
// the instant 2.5x settlement path through the real StartGame entry point).
func findNaturalSeed(player string) (string, bool) {
	now := time.Now()
	height := runtime.ChainHeight()
	nextNonce := nonce + 1
	for i := 0; i < 2000; i++ {
		candidate := "natural-" + strconv.Itoa(i)
		seed := ComputeSeed(candidate, player, height, now.UnixNano(), nextNonce)
		deck := NewShuffledDeck(seed)
		hand := []uint8{deck[51], deck[49]}
		dealer := []uint8{deck[50], deck[48]}
		if IsNatural(hand) && !IsNatural(dealer) {
			return candidate, true
		}
	}
	return "", false
}

func TestPracticeRound(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	alice := testutils.TestAddress("play-alice")
	testing.SetRealm(testing.NewUserRealm(alice))
	testing.SetOriginSend(chain.Coins{})

	StartGame(cross(cur), 0, "practice-seed")

	view := GetGameJSON(alice.String())
	if strings.Contains(view, "\"active\":true") {
		if strings.Contains(view, "\"seed\"") {
			t.Fatalf("live hand must not expose the seed")
		}
		if !strings.Contains(view, "\"dealerHidden\":true") {
			t.Fatalf("live hand must hide the hole card")
		}
		Stand(cross(cur))
	}
	done := GetGameJSON(alice.String())
	if !strings.Contains(done, "\"active\":false") || !strings.Contains(done, "\"seed\"") {
		t.Fatalf("settled hand must reveal the seed: %s", done)
	}
	if activeGames.Get(alice.String()) != nil {
		t.Fatalf("active hand should be cleared after settlement")
	}
	p, ok := hub.GetPlayer(alice)
	if !ok || p.PracticeGames != 1 || p.GamesPlayed != 0 || p.XP != 0 {
		t.Fatalf("unexpected practice profile: %+v ok=%v", p, ok)
	}
}

func TestLiveRound(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	alice := testutils.TestAddress("play-bob")
	fundHouse(cur, testutils.TestAddress("play-treasury"), 100000000)

	testing.IssueCoins(cardsAddr(), chain.Coins{chain.NewCoin("ugnot", 1000000)})
	testing.SetRealm(testing.NewUserRealm(alice))
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 1000000)})

	houseBefore := GetHouse()
	roundsBefore := houseBefore.TotalRounds
	bankBefore := banker.NewReadonlyBanker().GetCoin(alice, "ugnot")

	StartGame(cross(cur), 1000000, "live-seed")
	testing.SetOriginSend(chain.Coins{})

	// If the hand is still live, stand so the dealer plays out and settles.
	if activeGames.Get(alice.String()) != nil {
		Stand(cross(cur))
	}
	testing.SetOriginSend(chain.Coins{})

	h := GetHouse()
	if h.TotalRounds != roundsBefore+1 {
		t.Fatalf("rounds = %d, want %d", h.TotalRounds, roundsBefore+1)
	}
	if h.ActiveTables != houseBefore.ActiveTables {
		t.Fatalf("active tables = %d, want %d", h.ActiveTables, houseBefore.ActiveTables)
	}

	fin := finished.Get(alice.String())
	if fin == nil {
		t.Fatalf("missing settled hand")
	}
	g := fin.(Game)
	natural := g.Detail == DetailNatural
	wantPayout := PayoutFor(g.Outcome, g.Wager, natural)
	if g.Payout != wantPayout {
		t.Fatalf("payout = %d, want %d (outcome=%s detail=%s)", g.Payout, wantPayout, g.Outcome, g.Detail)
	}
	bankAfter := banker.NewReadonlyBanker().GetCoin(alice, "ugnot")
	if bankAfter != bankBefore+wantPayout {
		t.Fatalf("player balance = %d, want %d", bankAfter, bankBefore+wantPayout)
	}
	if h.HouseBankroll != houseBefore.HouseBankroll+1000000-wantPayout {
		t.Fatalf("house bankroll = %d, want %d", h.HouseBankroll, houseBefore.HouseBankroll+1000000-wantPayout)
	}
	p, ok := hub.GetPlayer(alice)
	if !ok || p.GamesPlayed != 1 || p.PracticeGames != 0 {
		t.Fatalf("unexpected live profile: %+v ok=%v", p, ok)
	}
	if p.Wins+p.Losses+p.Pushes != 1 {
		t.Fatalf("profile record does not sum to one live round: %+v", p)
	}
}

func TestNaturalBlackjackPaysTwoPointFiveX(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	player := testutils.TestAddress("play-natural")
	fundHouse(cur, testutils.TestAddress("play-treasury"), 50000000)

	testing.IssueCoins(cardsAddr(), chain.Coins{chain.NewCoin("ugnot", 1000000)})
	testing.SetRealm(testing.NewUserRealm(player))
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 1000000)})
	seedClient, found := findNaturalSeed(player.String())
	if !found {
		t.Fatalf("could not find a natural blackjack seed")
	}
	before := banker.NewReadonlyBanker().GetCoin(player, "ugnot")
	bankrollBefore := GetHouse().HouseBankroll

	StartGame(cross(cur), 1000000, seedClient)
	testing.SetOriginSend(chain.Coins{})

	if activeGames.Get(player.String()) != nil {
		t.Fatalf("natural blackjack must settle instantly")
	}
	fin := finished.Get(player.String())
	if fin == nil {
		t.Fatalf("missing settled hand")
	}
	g := fin.(Game)
	if g.Detail != DetailNatural || g.Outcome != arcade.OutcomeWin || g.Payout != 2500000 {
		t.Fatalf("natural result: outcome=%s detail=%s payout=%d", g.Outcome, g.Detail, g.Payout)
	}

	after := banker.NewReadonlyBanker().GetCoin(player, "ugnot")
	if after-before != 2500000 {
		t.Fatalf("natural payout = %d, want 2500000", after-before)
	}
	if GetHouse().HouseBankroll != bankrollBefore-1500000 {
		t.Fatalf("house bankroll = %d, want %d", GetHouse().HouseBankroll, bankrollBefore-1500000)
	}
	p, ok := hub.GetPlayer(player)
	if !ok || p.Wins != 1 || p.XP != 36 {
		t.Fatalf("unexpected profile: %+v ok=%v", p, ok)
	}
}

func TestDealerBustPaysDouble(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	player := testutils.TestAddress("play-dealer")
	fundHouse(cur, testutils.TestAddress("play-treasury"), 50000000)

	testing.IssueCoins(cardsAddr(), chain.Coins{chain.NewCoin("ugnot", 1000000)})
	testing.SetRealm(testing.NewUserRealm(player))
	testing.SetOriginSend(chain.Coins{})
	before := banker.NewReadonlyBanker().GetCoin(player, "ugnot")
	bankrollBefore := GetHouse().HouseBankroll

	g := Game{
		Player: player,
		Wager:  1000000,
		Seed:   11,
		Hand:   []uint8{8, 6}, // 10 + 8 = 18
		Dealer: []uint8{7, 4}, // 9 + 6 = 15, must hit
		Deck:   []uint8{2, 9}, // next card J = 10 -> dealer busts at 25
		Status: StatusPlayer,
	}
	activeGames.Set(player.String(), g)
	Stand(cross(cur))

	fin := finished.Get(player.String())
	if fin == nil {
		t.Fatalf("missing settled hand")
	}
	ng := fin.(Game)
	if ng.Outcome != arcade.OutcomeWin || ng.Payout != 2000000 {
		t.Fatalf("outcome=%s payout=%d, want win / 2000000", ng.Outcome, ng.Payout)
	}
	if HandValue(ng.Dealer) != 25 {
		t.Fatalf("dealer total = %d, want 25", HandValue(ng.Dealer))
	}
	after := banker.NewReadonlyBanker().GetCoin(player, "ugnot")
	if after-before != 2000000 {
		t.Fatalf("win payout = %d, want 2000000", after-before)
	}
	if GetHouse().HouseBankroll != bankrollBefore-1000000 {
		t.Fatalf("house bankroll = %d, want %d", GetHouse().HouseBankroll, bankrollBefore-1000000)
	}
}

func TestGuards(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	alice := testutils.TestAddress("play-guard")

	// A contract realm cannot start a game on behalf of a user.
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/evil/router"))
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), 0, "x") })

	testing.SetRealm(testing.NewUserRealm(alice))

	// Wager below table minimum.
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", MinWager-1)})
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), MinWager-1, "x") })

	// Wager above table maximum.
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", MaxWager+1)})
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), MaxWager+1, "x") })

	// Live wager without attaching coins.
	testing.SetOriginSend(chain.Coins{})
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), MinWager, "x") })

	// Envelope does not match the declared wager.
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", MinWager+1)})
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), MinWager, "x") })

	// Practice rounds reject attached coins.
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 5)})
	expectAbort(t, cur, func(cur realm) { StartGame(cross(cur), 0, "x") })

	// No active hand to act on.
	testing.SetOriginSend(chain.Coins{})
	expectAbort(t, cur, func(cur realm) { Hit(cross(cur)) })
	expectAbort(t, cur, func(cur realm) { Stand(cross(cur)) })

	// Non-admin cannot withdraw the house bankroll.
	expectAbort(t, cur, func(cur realm) { WithdrawHouse(cross(cur), 1) })
}

func TestHouseFundAndWithdraw(cur realm, t *testing.T) {
	ensureRegistered(cur, t)
	if Admin().String() == "" {
		testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("gizmo-admin")))
		ClaimAdmin(cross(cur))
	}
	adminAddr := Admin()
	funder := testutils.TestAddress("play-funder")
	before := GetHouse()
	fundHouse(cur, funder, 7000000)
	mid := GetHouse()
	if mid.HouseBankroll != before.HouseBankroll+7000000 {
		t.Fatalf("bankroll = %d, want %d", mid.HouseBankroll, before.HouseBankroll+7000000)
	}

	testing.SetRealm(testing.NewUserRealm(adminAddr))
	testing.SetOriginSend(chain.Coins{})
	adminBefore := banker.NewReadonlyBanker().GetCoin(adminAddr, "ugnot")
	WithdrawHouse(cross(cur), 2000000)
	adminAfter := banker.NewReadonlyBanker().GetCoin(adminAddr, "ugnot")
	if adminAfter-adminBefore != 2000000 {
		t.Fatalf("admin received %d, want 2000000", adminAfter-adminBefore)
	}
	after := GetHouse()
	if after.HouseBankroll != mid.HouseBankroll-2000000 {
		t.Fatalf("bankroll = %d, want %d", after.HouseBankroll, mid.HouseBankroll-2000000)
	}
	// Over-withdrawal is rejected.
	expectAbort(t, cur, func(cur realm) { WithdrawHouse(cross(cur), after.HouseBankroll+1) })
}
