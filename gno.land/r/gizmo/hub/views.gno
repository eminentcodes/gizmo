package hub

import (
	"strconv"
	"strings"

	"gno.land/p/gizmo/arcade"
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

func gameJSON(info arcade.GameInfo) string {
	return "{" +
		"\"id\":" + jsonStr(info.ID) +
		",\"slug\":" + jsonStr(info.Slug) +
		",\"name\":" + jsonStr(info.Name) +
		",\"tagline\":" + jsonStr(info.Tagline) +
		",\"modulePath\":" + jsonStr(info.ModulePath) +
		",\"category\":" + jsonStr(info.Category) +
		",\"minWager\":" + strconv.FormatInt(info.MinWager, 10) +
		",\"maxWager\":" + strconv.FormatInt(info.MaxWager, 10) +
		",\"active\":" + strconv.FormatBool(info.Active) +
		",\"registeredAt\":" + strconv.FormatInt(info.RegisteredAt, 10) +
		"}"
}

func playerJSON(p arcade.PlayerProfile) string {
	return "{" +
		"\"address\":" + jsonStr(p.Address.String()) +
		",\"gamesPlayed\":" + strconv.FormatInt(p.GamesPlayed, 10) +
		",\"practiceGames\":" + strconv.FormatInt(p.PracticeGames, 10) +
		",\"wins\":" + strconv.FormatInt(p.Wins, 10) +
		",\"losses\":" + strconv.FormatInt(p.Losses, 10) +
		",\"pushes\":" + strconv.FormatInt(p.Pushes, 10) +
		",\"xp\":" + strconv.FormatInt(p.XP, 10) +
		",\"wagered\":" + strconv.FormatInt(p.Wagered, 10) +
		",\"won\":" + strconv.FormatInt(p.Won, 10) +
		",\"streak\":" + strconv.FormatInt(p.Streak, 10) +
		",\"bestStreak\":" + strconv.FormatInt(p.BestStreak, 10) +
		",\"winRateBps\":" + strconv.FormatInt(arcade.WinRateBps(p.Wins, p.GamesPlayed), 10) +
		",\"lastPlayed\":" + strconv.FormatInt(p.LastPlayed, 10) +
		"}"
}

func matchJSON(m arcade.MatchRecord) string {
	return "{" +
		"\"seq\":" + strconv.FormatInt(m.Seq, 10) +
		",\"player\":" + jsonStr(m.Player.String()) +
		",\"gameId\":" + jsonStr(m.GameID) +
		",\"outcome\":" + jsonStr(m.Outcome) +
		",\"wager\":" + strconv.FormatInt(m.Wager, 10) +
		",\"payout\":" + strconv.FormatInt(m.Payout, 10) +
		",\"practice\":" + strconv.FormatBool(m.Practice) +
		",\"detail\":" + jsonStr(m.Detail) +
		",\"height\":" + strconv.FormatInt(m.Height, 10) +
		"}"
}

func leaderboardJSON(entries []arcade.LeaderboardEntry) string {
	out := "["
	for i := 0; i < len(entries); i++ {
		if i > 0 {
			out = out + ","
		}
		e := entries[i]
		out = out + "{" +
			"\"rank\":" + strconv.Itoa(e.Rank) +
			",\"address\":" + jsonStr(e.Address.String()) +
			",\"xp\":" + strconv.FormatInt(e.XP, 10) +
			",\"gamesPlayed\":" + strconv.FormatInt(e.GamesPlayed, 10) +
			",\"wins\":" + strconv.FormatInt(e.Wins, 10) +
			",\"winRateBps\":" + strconv.FormatInt(e.WinRateBps, 10) +
			",\"bestStreak\":" + strconv.FormatInt(e.BestStreak, 10) +
			"}"
	}
	return out + "]"
}

func matchesJSON(ms []arcade.MatchRecord) string {
	out := "["
	for i := 0; i < len(ms); i++ {
		if i > 0 {
			out = out + ","
		}
		out = out + matchJSON(ms[i])
	}
	return out + "]"
}

// GetStatsJSON returns the hub snapshot as a JSON object string.
func GetStatsJSON() string {
	st := GetStats()
	return "{" +
		"\"games\":" + strconv.Itoa(st.Games) +
		",\"activeGames\":" + strconv.Itoa(st.ActiveGames) +
		",\"players\":" + strconv.Itoa(st.Players) +
		",\"rounds\":" + strconv.FormatInt(st.Rounds, 10) +
		",\"wagered\":" + strconv.FormatInt(st.Wagered, 10) +
		",\"paidOut\":" + strconv.FormatInt(st.PaidOut, 10) +
		",\"totalXp\":" + strconv.FormatInt(st.TotalXP, 10) +
		",\"admin\":" + jsonStr(admin.String()) +
		"}"
}

// GetGamesJSON returns every registered game as a JSON array string.
func GetGamesJSON() string {
	gs := GetGames()
	out := "["
	for i := 0; i < len(gs); i++ {
		if i > 0 {
			out = out + ","
		}
		out = out + gameJSON(gs[i])
	}
	return out + "]"
}

// GetLeaderboardJSON returns the ranked Hall of Fame as a JSON array string.
func GetLeaderboardJSON(limit int) string {
	return leaderboardJSON(GetLeaderboard(limit))
}

// GetRecentMatchesJSON returns the newest hub match feed entries.
func GetRecentMatchesJSON(limit int) string {
	return matchesJSON(GetRecentMatches(limit))
}

// GetPlayerJSON returns a player's Arcade Pass as a JSON object string.
func GetPlayerJSON(addr string) string {
	val := profiles.Get(addr)
	if val == nil {
		return "{\"found\":false,\"profile\":null}"
	}
	p := val.(arcade.PlayerProfile)
	return "{\"found\":true,\"profile\":" + playerJSON(p) + "}"
}

// GetPlayerMatchesJSON returns a player's verified match history.
func GetPlayerMatchesJSON(addr string, limit int) string {
	if limit <= 0 {
		limit = MaxMatchesPerPlayer
	}
	out := []arcade.MatchRecord{}
	playerLog.ReverseIterate(addr+":", addr+";", func(_ string, val any) bool {
		out = append(out, val.(arcade.MatchRecord))
		return len(out) >= limit
	})
	return matchesJSON(out)
}

// ---------------------------------------------------------------------------
// Render: gnoweb markdown dashboard
// ---------------------------------------------------------------------------

func formatBps(bps int64) string {
	whole := bps / 100
	frac := bps % 100
	f := strconv.FormatInt(frac, 10)
	if frac < 10 {
		f = "0" + f
	}
	return strconv.FormatInt(whole, 10) + "." + f + "%"
}

func renderGames() string {
	out := "## Registered games\n\n"
	gs := GetGames()
	if len(gs) == 0 {
		return out + "_No games registered yet._\n"
	}
	out = out + "| ID | Game | Module | Status | Wager range (ugnot) |\n"
	out = out + "| --- | --- | --- | --- | --- |\n"
	for i := 0; i < len(gs); i++ {
		g := gs[i]
		status := "paused"
		if g.Active {
			status = "live"
		}
		out = out + "| " + g.ID + " | " + g.Name + " | `" + g.ModulePath + "` | " + status +
			" | " + strconv.FormatInt(g.MinWager, 10) + " - " + strconv.FormatInt(g.MaxWager, 10) + " |\n"
	}
	return out
}

func renderLeaderboard(limit int) string {
	entries := GetLeaderboard(limit)
	out := "## Global leaderboard\n\n"
	if len(entries) == 0 {
		return out + "_No live rounds settled yet._\n"
	}
	out = out + "| # | Player | XP | Rounds | Win rate | Best streak |\n"
	out = out + "| --- | --- | --- | --- | --- | --- |\n"
	for i := 0; i < len(entries); i++ {
		e := entries[i]
		out = out + "| " + strconv.Itoa(e.Rank) +
			" | `" + e.Address.String() + "`" +
			" | " + strconv.FormatInt(e.XP, 10) +
			" | " + strconv.FormatInt(e.GamesPlayed, 10) +
			" | " + formatBps(e.WinRateBps) +
			" | " + strconv.FormatInt(e.BestStreak, 10) + " |\n"
	}
	return out
}

func renderRecent(limit int) string {
	ms := GetRecentMatches(limit)
	out := "## Recent matches\n\n"
	if len(ms) == 0 {
		return out + "_No matches settled yet._\n"
	}
	out = out + "| Seq | Player | Game | Result | Wager | Payout | Detail |\n"
	out = out + "| --- | --- | --- | --- | --- | --- | --- |\n"
	for i := 0; i < len(ms); i++ {
		m := ms[i]
		kind := "live"
		if m.Practice {
			kind = "practice"
		}
		out = out + "| " + strconv.FormatInt(m.Seq, 10) +
			" | `" + m.Player.String() + "`" +
			" | " + m.GameID +
			" | " + m.Outcome + " (" + kind + ")" +
			" | " + strconv.FormatInt(m.Wager, 10) +
			" | " + strconv.FormatInt(m.Payout, 10) +
			" | " + m.Detail + " |\n"
	}
	return out
}

func renderPlayer(addr string) string {
	val := profiles.Get(addr)
	out := "# Arcade Pass\n\n"
	if val == nil {
		return out + "No Arcade Pass found for `" + addr + "`.\n"
	}
	p := val.(arcade.PlayerProfile)
	out = out + "**Player:** `" + p.Address.String() + "`\n\n"
	out = out + "| Metric | Value |\n| --- | --- |\n"
	out = out + "| XP | " + strconv.FormatInt(p.XP, 10) + " |\n"
	out = out + "| Live rounds | " + strconv.FormatInt(p.GamesPlayed, 10) + " |\n"
	out = out + "| Practice rounds | " + strconv.FormatInt(p.PracticeGames, 10) + " |\n"
	out = out + "| Record (W-L-P) | " + strconv.FormatInt(p.Wins, 10) + "-" + strconv.FormatInt(p.Losses, 10) + "-" + strconv.FormatInt(p.Pushes, 10) + " |\n"
	out = out + "| Win rate | " + formatBps(arcade.WinRateBps(p.Wins, p.GamesPlayed)) + " |\n"
	out = out + "| Current streak | " + strconv.FormatInt(p.Streak, 10) + " |\n"
	out = out + "| Best streak | " + strconv.FormatInt(p.BestStreak, 10) + " |\n"
	out = out + "| Wagered | " + strconv.FormatInt(p.Wagered, 10) + " ugnot |\n"
	out = out + "| Won | " + strconv.FormatInt(p.Won, 10) + " ugnot |\n\n"

	ms := GetPlayerMatches(p.Address, MaxMatchesPerPlayer)
	out = out + "## Verified match history\n\n"
	if len(ms) == 0 {
		return out + "_No matches yet._\n"
	}
	out = out + "| Seq | Game | Result | Wager | Payout | Detail |\n"
	out = out + "| --- | --- | --- | --- | --- | --- |\n"
	for i := 0; i < len(ms); i++ {
		m := ms[i]
		kind := "live"
		if m.Practice {
			kind = "practice"
		}
		out = out + "| " + strconv.FormatInt(m.Seq, 10) +
			" | " + m.GameID +
			" | " + m.Outcome + " (" + kind + ")" +
			" | " + strconv.FormatInt(m.Wager, 10) +
			" | " + strconv.FormatInt(m.Payout, 10) +
			" | " + m.Detail + " |\n"
	}
	return out
}

// Render serves the gnoweb dashboard and sub-pages:
//   - ""                  full arcade dashboard
//   - "leaderboard"       top 25 players
//   - "games"             registered modules
//   - "matches"           recent match feed
//   - "player/<address>"  one Arcade Pass
func Render(path string) string {
	path = strings.TrimSpace(path)
	if strings.HasPrefix(path, "player/") {
		return renderPlayer(strings.TrimPrefix(path, "player/"))
	}
	switch path {
	case "leaderboard":
		return "# Gizmo Arcade Hub\n\n" + renderLeaderboard(25)
	case "games":
		return "# Gizmo Arcade Hub\n\n" + renderGames()
	case "matches":
		return "# Gizmo Arcade Hub\n\n" + renderRecent(25)
	case "":
		// fall through to the full dashboard
	default:
		return "# Gizmo Arcade Hub\n\nUnknown page. Try the dashboard, `leaderboard`, `games`, `matches` or `player/<address>`.\n"
	}
	st := GetStats()
	out := "# Gizmo Arcade Hub\n\n"
	out = out + "Insert coin. Play on-chain. One Arcade Pass, every game.\n\n"
	out = out + "## Arcade snapshot\n\n"
	out = out + "- Registered games: " + strconv.Itoa(st.Games) + " (" + strconv.Itoa(st.ActiveGames) + " active)\n"
	out = out + "- Arcade Passes: " + strconv.Itoa(st.Players) + "\n"
	out = out + "- Rounds settled: " + strconv.FormatInt(st.Rounds, 10) + "\n"
	out = out + "- Total wagered: " + strconv.FormatInt(st.Wagered, 10) + " ugnot\n"
	out = out + "- Total paid out: " + strconv.FormatInt(st.PaidOut, 10) + " ugnot\n"
	out = out + "- Total XP awarded: " + strconv.FormatInt(st.TotalXP, 10) + "\n\n"
	out = out + renderGames() + "\n"
	out = out + renderLeaderboard(10) + "\n"
	out = out + renderRecent(10)
	return out
}
