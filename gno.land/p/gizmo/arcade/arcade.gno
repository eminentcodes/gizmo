// Package arcade defines the shared data model and progression rules for
// the Gizmo on-chain arcade. It is a pure package: realms import it for
// the common registry, profile and match-record types.
package arcade

const (
	OutcomeWin  = "win"
	OutcomeLoss = "loss"
	OutcomePush = "push"
)

// GameInfo is the hub registry entry for one pluggable game module.
type GameInfo struct {
	ID           string
	Slug         string
	Name         string
	Tagline      string
	ModulePath   string
	Category     string
	MinWager     int64
	MaxWager     int64
	Active       bool
	RegisteredAt int64
}

// MatchRecord is one settled round reported to the hub by a game module.
type MatchRecord struct {
	Seq      int64
	Player   address
	GameID   string
	Outcome  string
	Wager    int64
	Payout   int64
	Practice bool
	Detail   string
	Height   int64
}

// PlayerProfile is the cross-game Arcade Pass of a single player.
type PlayerProfile struct {
	Address       address
	GamesPlayed   int64
	PracticeGames int64
	Wins          int64
	Losses        int64
	Pushes        int64
	XP            int64
	Wagered       int64
	Won           int64
	Streak        int64
	BestStreak    int64
	LastPlayed    int64
}

// LeaderboardEntry is one ranked row of the global Hall of Fame.
type LeaderboardEntry struct {
	Rank        int
	Address     address
	XP          int64
	GamesPlayed int64
	Wins        int64
	WinRateBps  int64
	BestStreak  int64
}

// WinRateBps returns wins/games in basis points (10000 = 100.00%).
func WinRateBps(wins, games int64) int64 {
	if games <= 0 {
		return 0
	}
	return (wins * 10000) / games
}

// XPFor is the hub-controlled XP curve for a settled match. Practice
// rounds never earn XP, so the leaderboard cannot be farmed without
// putting ugnot at risk.
func XPFor(outcome string, wager int64, practice bool) int64 {
	if practice {
		return 0
	}
	var xp int64 = 10
	switch outcome {
	case OutcomeWin:
		xp = xp + 25
	case OutcomePush:
		xp = xp + 5
	}
	if wager > 0 {
		bonus := wager / 1000000
		if bonus > 10 {
			bonus = 10
		}
		xp = xp + bonus
	}
	return xp
}
