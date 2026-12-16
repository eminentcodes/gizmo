package cards

import (
	"strconv"
	"strings"
)

// ---------------------------------------------------------------------------
// JSON views (consumed by the Next.js frontend through vm/qeval_json)
// ---------------------------------------------------------------------------

func jsonStr(s string) string {
	s = strings.ReplaceAll(s, "\\", "\\\\")
	s = strings.ReplaceAll(s, "\"", "\\\"")
	s = strings.ReplaceAll(s, "\n", "\\n")
	s = strings.ReplaceAll(s, "\r", "\\r")
	s = strings.ReplaceAll(s, "\t", "\\t")
	return "\"" + s + "\""
}

func cardsJSON(cs []uint8) string {
	out := "["
	for i := 0; i < len(cs); i++ {
		if i > 0 {
			out = out + ","
		}
		out = out + strconv.Itoa(int(cs[i]))
	}
	return out + "]"
}

// gameJSON serializes one hand. While a hand is live the dealer's hole card
// (and the hidden deck order / seed) is never exposed: only the dealer's
// up-card is returned. Once settled, everything is revealed for verification.
func gameJSON(g Game, reveal bool) string {
	dealer := g.Dealer
	if !reveal && len(dealer) > 1 {
		dealer = dealer[:1]
	}
	playerTotal := HandValue(g.Hand)
	dealerTotal := HandValue(dealer)
	out := "{" +
		"\"player\":" + jsonStr(g.Player.String()) +
		",\"wager\":" + strconv.FormatInt(g.Wager, 10) +
		",\"practice\":" + strconv.FormatBool(g.Practice) +
		",\"status\":" + jsonStr(g.Status) +
		",\"hand\":" + cardsJSON(g.Hand) +
		",\"dealer\":" + cardsJSON(dealer) +
		",\"dealerHidden\":" + strconv.FormatBool(!reveal && len(g.Dealer) > 1) +
		",\"playerTotal\":" + strconv.Itoa(playerTotal) +
		",\"dealerTotal\":" + strconv.Itoa(dealerTotal) +
		",\"playerNatural\":" + strconv.FormatBool(IsNatural(g.Hand)) +
		",\"outcome\":" + jsonStr(g.Outcome) +
		",\"payout\":" + strconv.FormatInt(g.Payout, 10) +
		",\"detail\":" + jsonStr(g.Detail) +
		",\"startedAt\":" + strconv.FormatInt(g.StartedAt, 10) +
		",\"settledAt\":" + strconv.FormatInt(g.SettledAt, 10)
	if reveal {
		// Seeds are uint64 values that can exceed JavaScript's safe integer
		// range, so expose the exact decimal as a JSON string for replay.
		out = out + ",\"seed\":" + jsonStr(strconv.FormatUint(g.Seed, 10)) +
			",\"clientSeed\":" + jsonStr(g.ClientSeed) +
			",\"deck\":" + cardsJSON(g.Deck)
	}
	return out + "}"
}

// GetGameJSON returns the public view of a player's live hand or, when no
// hand is active, their last settled hand with the seed and deck revealed.
func GetGameJSON(addr string) string {
	if val := activeGames.Get(addr); val != nil {
		g := val.(Game)
		return "{\"active\":true,\"game\":" + gameJSON(g, false) + "}"
	}
	if val := finished.Get(addr); val != nil {
		g := val.(Game)
		return "{\"active\":false,\"last\":" + gameJSON(g, true) + "}"
	}
	return "{\"active\":false,\"last\":null}"
}

// GetHouseJSON returns the public table snapshot as a JSON object string.
func GetHouseJSON() string {
	h := GetHouse()
	return "{" +
		"\"gameId\":" + jsonStr(h.GameID) +
		",\"name\":" + jsonStr(ModuleName) +
		",\"houseBankroll\":" + strconv.FormatInt(h.HouseBankroll, 10) +
		",\"minWager\":" + strconv.FormatInt(h.MinWager, 10) +
		",\"maxWager\":" + strconv.FormatInt(h.MaxWager, 10) +
		",\"totalRounds\":" + strconv.FormatInt(h.TotalRounds, 10) +
		",\"totalWagered\":" + strconv.FormatInt(h.TotalWagered, 10) +
		",\"totalPaid\":" + strconv.FormatInt(h.TotalPaid, 10) +
		",\"totalFunded\":" + strconv.FormatInt(h.TotalFunded, 10) +
		",\"totalWithdrawn\":" + strconv.FormatInt(h.TotalWithdrawn, 10) +
		",\"activeTables\":" + strconv.Itoa(h.ActiveTables) +
		",\"admin\":" + jsonStr(h.Admin.String()) +
		"}"
}

// ---------------------------------------------------------------------------
// Render: gnoweb pages
// ---------------------------------------------------------------------------

func renderRules() string {
	out := "## House rules\n\n"
	out = out + "- Goal: get closer to 21 than the dealer without going over.\n"
	out = out + "- Blackjack pays 2.5x (natural 21 on the first two cards). Any other winning hand pays 2x.\n"
	out = out + "- Push returns the stake; a loss pays nothing.\n"
	out = out + "- The dealer stands on all 17 (including soft 17).\n"
	out = out + "- Practice rounds cost nothing and never award XP.\n"
	out = out + "- Every shuffle is Fisher-Yates over a fresh 52-card deck, driven by SplitMix64.\n"
	out = out + "  The seed is committed when the hand is dealt and revealed when it settles;\n"
	out = out + "  call `SolveDeck(seed)` to replay the exact deck and verify every card.\n"
	return out
}

func renderGame(addr string) string {
	out := "# Gizmo Cards - Table\n\n"
	if !isValidAddressShape(addr) {
		return out + "Invalid player address.\n"
	}
	reveal := false
	var g Game
	if val := activeGames.Get(addr); val != nil {
		g = val.(Game)
		out = out + "**Status:** live hand\n\n"
	} else if val := finished.Get(addr); val != nil {
		g = val.(Game)
		reveal = true
		out = out + "**Status:** settled\n\n"
	} else {
		return out + "No hand found for `" + addr + "`.\n"
	}
	dealerCards := g.Dealer
	if !reveal && len(dealerCards) > 1 {
		dealerCards = dealerCards[:1]
	}
	out = out + "**Player:** `" + g.Player.String() + "`\n\n"
	out = out + "| Side | Cards | Total |\n| --- | --- | --- |\n"
	out = out + "| Player | " + HandLabel(g.Hand) + " | " + strconv.Itoa(HandValue(g.Hand)) + " |\n"
	out = out + "| Dealer | " + HandLabel(dealerCards) + hiddenSuffix(reveal, g.Dealer) + " | " + strconv.Itoa(HandValue(dealerCards)) + " |\n\n"
	mode := "live"
	if g.Practice {
		mode = "practice"
	}
	out = out + "- Mode: " + mode + "\n"
	out = out + "- Wager: " + strconv.FormatInt(g.Wager, 10) + " ugnot\n"
	if reveal {
		out = out + "- Outcome: " + g.Outcome + " (" + g.Detail + ")\n"
		out = out + "- Payout: " + strconv.FormatInt(g.Payout, 10) + " ugnot\n"
		out = out + "- Seed: " + strconv.FormatUint(g.Seed, 10) + "\n"
		out = out + "- Client seed: `" + g.ClientSeed + "`\n"
		out = out + "- Deck replay: `SolveDeck(" + strconv.FormatUint(g.Seed, 10) + ")`\n"
	}
	return out
}

func hiddenSuffix(reveal bool, dealer []uint8) string {
	if !reveal && len(dealer) > 1 {
		return " ?"
	}
	return ""
}

func isValidAddressShape(addr string) bool {
	return len(addr) > 0 && len(addr) <= 64
}

// Render serves the gnoweb table page:
//   - ""                house overview and rules
//   - "rules"           payout rules and fairness notes
//   - "game/<address>"  public table view for one player
func Render(path string) string {
	path = strings.TrimSpace(path)
	if path == "rules" {
		return "# Gizmo Cards - Rules\n\n" + renderRules()
	}
	if strings.HasPrefix(path, "game/") {
		return renderGame(strings.TrimPrefix(path, "game/"))
	}
	if path != "" {
		return "# Gizmo Cards\n\nUnknown page. Try the dashboard, `rules` or `game/<address>`.\n"
	}
	h := GetHouse()
	out := "# Gizmo Cards - On-Chain Blackjack\n\n"
	out = out + "Fast 30-second rounds. Practice for free or wager ugnot and get paid in the same transaction.\n\n"
	out = out + "## Table snapshot\n\n"
	out = out + "- House bankroll: " + strconv.FormatInt(h.HouseBankroll, 10) + " ugnot\n"
	out = out + "- Wager range: " + strconv.FormatInt(h.MinWager, 10) + " - " + strconv.FormatInt(h.MaxWager, 10) + " ugnot\n"
	out = out + "- Active tables: " + strconv.Itoa(h.ActiveTables) + "\n"
	out = out + "- Rounds settled: " + strconv.FormatInt(h.TotalRounds, 10) + "\n"
	out = out + "- Total wagered: " + strconv.FormatInt(h.TotalWagered, 10) + " ugnot\n"
	out = out + "- Total paid out: " + strconv.FormatInt(h.TotalPaid, 10) + " ugnot\n\n"
	out = out + renderRules()
	out = out + "\n---\n\nHub profiles and leaderboard: `/r/gizmo/hub`\n"
	return out
}
