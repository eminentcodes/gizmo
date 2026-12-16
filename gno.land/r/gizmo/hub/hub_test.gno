package hub

import (
	"strings"
	"testing"

	"gno.land/p/gizmo/arcade"
	"gno.land/p/nt/testutils/v0"
)

func expectAbort(t *testing.T, rlm realm, fn func(realm)) {
	r := revive(func() { fn(cross(rlm)) })
	if r == nil {
		t.Fatalf("expected abort, got none")
	}
}

func TestRegisterAndRecord(cur realm, t *testing.T) {
	adminAddr := testutils.TestAddress("gizmo-admin")
	admin = adminAddr
	alice := testutils.TestAddress("alice")
	bob := testutils.TestAddress("bob")
	gamePath := "gno.land/r/gizmo/cards"

	// Non-admin cannot register a module.
	testing.SetRealm(testing.NewUserRealm(alice))
	expectAbort(t, cur, func(cur realm) {
		RegisterGame(cross(cur), arcade.GameInfo{ID: "cards", Slug: "cards", Name: "On-Chain Blackjack", ModulePath: gamePath})
	})

	// Admin registers the flagship module.
	testing.SetRealm(testing.NewUserRealm(adminAddr))
	RegisterGame(cross(cur), arcade.GameInfo{
		ID:         "cards",
		Slug:       "cards",
		Name:       "On-Chain Blackjack",
		Tagline:    "Fast 30-second hands.",
		ModulePath: gamePath,
		Category:   "cards",
		MinWager:   100000,
		MaxWager:   10000000,
	})
	if _, ok := GetGame("cards"); !ok {
		t.Fatalf("expected cards game to be registered")
	}
	if g, ok := GetGameBySlug("cards"); !ok || g.ID != "cards" {
		t.Fatalf("expected slug lookup to return cards")
	}
	// Duplicate ID is rejected.
	expectAbort(t, cur, func(cur realm) {
		RegisterGame(cross(cur), arcade.GameInfo{ID: "cards", Slug: "other", Name: "Dup", ModulePath: "gno.land/r/gizmo/dup"})
	})

	// Unregistered modules cannot record matches.
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/evil/game"))
	expectAbort(t, cur, func(cur realm) {
		RecordMatch(cross(cur), arcade.MatchRecord{Player: alice, Outcome: arcade.OutcomeWin, Wager: 1000000, Payout: 2000000})
	})

	// Registered module records a win, a loss and a practice round.
	testing.SetRealm(testing.NewCodeRealm(gamePath))
	RecordMatch(cross(cur), arcade.MatchRecord{Player: alice, Outcome: arcade.OutcomeWin, Wager: 1000000, Payout: 2000000, Detail: "player 20 beats dealer 18"})
	RecordMatch(cross(cur), arcade.MatchRecord{Player: alice, Outcome: arcade.OutcomeLoss, Wager: 1000000, Payout: 0, Detail: "dealer 19 beats player 18"})
	RecordMatch(cross(cur), arcade.MatchRecord{Player: alice, Outcome: arcade.OutcomeWin, Wager: 0, Payout: 0, Detail: "practice"})
	RecordMatch(cross(cur), arcade.MatchRecord{Player: bob, Outcome: arcade.OutcomePush, Wager: 2000000, Payout: 2000000, Detail: "push on 19"})

	p, ok := GetPlayer(alice)
	if !ok {
		t.Fatalf("expected alice profile")
	}
	if p.GamesPlayed != 2 || p.PracticeGames != 1 {
		t.Fatalf("alice games: live=%d practice=%d, want 2/1", p.GamesPlayed, p.PracticeGames)
	}
	if p.Wins != 1 || p.Losses != 1 || p.Pushes != 0 {
		t.Fatalf("alice record: %d-%d-%d, want 1-1-0", p.Wins, p.Losses, p.Pushes)
	}
	// Win XP: 10 + 25 + 1 (1 GNO wager bonus) = 36.
	// Loss XP: 10 + 1 (same wager bonus) = 11. Practice: 0. Total 47.
	if p.XP != 47 {
		t.Fatalf("alice XP = %d, want 47", p.XP)
	}
	if p.BestStreak != 1 || p.Streak != 0 {
		t.Fatalf("alice streak=%d best=%d, want 0/1", p.Streak, p.BestStreak)
	}
	if p.Wagered != 2000000 || p.Won != 2000000 {
		t.Fatalf("alice wagered=%d won=%d, want 2000000/2000000", p.Wagered, p.Won)
	}

	// Leaderboard: alice (47 XP) ranks above bob (15 XP).
	board := GetLeaderboard(10)
	if len(board) != 2 {
		t.Fatalf("leaderboard len = %d, want 2", len(board))
	}
	if board[0].Address != alice || board[0].Rank != 1 || board[0].XP != 47 {
		t.Fatalf("leaderboard[0] = %+v", board[0])
	}
	if board[0].WinRateBps != 5000 {
		t.Fatalf("alice win rate bps = %d, want 5000", board[0].WinRateBps)
	}
	if board[1].Address != bob || board[1].Rank != 2 {
		t.Fatalf("leaderboard[1] = %+v", board[1])
	}

	// Match feeds.
	if ms := GetRecentMatches(10); len(ms) != 4 {
		t.Fatalf("recent matches = %d, want 4", len(ms))
	}
	if ms := GetPlayerMatches(alice, 10); len(ms) != 3 {
		t.Fatalf("alice matches = %d, want 3", len(ms))
	}

	// Pausing blocks new matches.
	testing.SetRealm(testing.NewUserRealm(adminAddr))
	SetGameActive(cross(cur), "cards", false)
	testing.SetRealm(testing.NewCodeRealm(gamePath))
	expectAbort(t, cur, func(cur realm) {
		RecordMatch(cross(cur), arcade.MatchRecord{Player: alice, Outcome: arcade.OutcomeLoss, Wager: 1000000, Payout: 0})
	})

	// JSON views are well-formed and carry the recorded stats.
	lj := GetLeaderboardJSON(5)
	if !strings.Contains(lj, "\"xp\":47") || !strings.Contains(lj, alice.String()) {
		t.Fatalf("unexpected leaderboard JSON: %s", lj)
	}
	pj := GetPlayerJSON(alice.String())
	if !strings.Contains(pj, "\"found\":true") || !strings.Contains(pj, "\"gamesPlayed\":2") {
		t.Fatalf("unexpected player JSON: %s", pj)
	}
	if missing := GetPlayerJSON(bob.String() + "x"); !strings.Contains(missing, "\"found\":false") {
		t.Fatalf("unexpected missing-player JSON: %s", missing)
	}
	gj := GetGamesJSON()
	if !strings.Contains(gj, "\"id\":\"cards\"") {
		t.Fatalf("unexpected games JSON: %s", gj)
	}

	// Render dashboard includes the expected sections.
	view := Render("")
	if !strings.Contains(view, "# Gizmo Arcade Hub") || !strings.Contains(view, "Global leaderboard") {
		t.Fatalf("unexpected dashboard render")
	}
	if pv := Render("player/" + alice.String()); !strings.Contains(pv, "Arcade Pass") || !strings.Contains(pv, "47") {
		t.Fatalf("unexpected player render: %s", pv)
	}
}

func TestStatsAndCaps(cur realm, t *testing.T) {
	adminAddr := testutils.TestAddress("gizmo-admin")
	admin = adminAddr
	carol := testutils.TestAddress("carol")
	gamePath := "gno.land/r/gizmo/cards"
	testing.SetRealm(testing.NewUserRealm(adminAddr))
	if games.Get("cards") == nil {
		RegisterGame(cross(cur), arcade.GameInfo{ID: "cards", Slug: "cards", Name: "On-Chain Blackjack", ModulePath: gamePath, MaxWager: 10000000})
	} else {
		SetGameActive(cross(cur), "cards", true)
	}

	before := GetStats()
	testing.SetRealm(testing.NewCodeRealm(gamePath))
	for i := 0; i < MaxMatchesPerPlayer+5; i++ {
		RecordMatch(cross(cur), arcade.MatchRecord{Player: carol, Outcome: arcade.OutcomeLoss, Wager: 1000000, Payout: 0})
	}
	if ms := GetPlayerMatches(carol, 100); len(ms) != MaxMatchesPerPlayer {
		t.Fatalf("player history = %d, want capped at %d", len(ms), MaxMatchesPerPlayer)
	}
	st := GetStats()
	if st.Games != 1 || st.ActiveGames != 1 || st.Players != before.Players+1 || st.Rounds != before.Rounds+MaxMatchesPerPlayer+5 {
		t.Fatalf("unexpected stats: %+v", st)
	}
	wantRecent := before.Rounds + int64(MaxMatchesPerPlayer+5)
	if wantRecent > MaxRecentMatches {
		wantRecent = MaxRecentMatches
	}
	if ms := GetRecentMatches(100); len(ms) != int(wantRecent) {
		t.Fatalf("recent matches = %d, want %d", len(ms), wantRecent)
	}
}

func TestRegisterGameSimple(cur realm, t *testing.T) {
	adminAddr := testutils.TestAddress("gizmo-admin")
	admin = adminAddr
	player := testutils.TestAddress("dice-player")

	testing.SetRealm(testing.NewUserRealm(player))
	expectAbort(t, cur, func(cur realm) {
		RegisterGameSimple(cross(cur), "dice", "dice", "GnoDice", "Roll high.", "gno.land/r/gizmo/dice", "dice", 100000, 5000000)
	})

	testing.SetRealm(testing.NewUserRealm(adminAddr))
	RegisterGameSimple(cross(cur), "dice", "dice", "GnoDice", "Roll high.", "gno.land/r/gizmo/dice", "dice", 100000, 5000000)
	g, ok := GetGameBySlug("dice")
	if !ok {
		t.Fatalf("expected dice game by slug")
	}
	if g.ID != "dice" || g.Name != "GnoDice" || g.Tagline != "Roll high." || g.ModulePath != "gno.land/r/gizmo/dice" || g.Category != "dice" || g.MinWager != 100000 || g.MaxWager != 5000000 || !g.Active {
		t.Fatalf("unexpected registered game: %+v", g)
	}
}
