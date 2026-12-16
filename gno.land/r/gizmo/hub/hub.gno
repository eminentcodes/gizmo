// Gizmo Arcade Hub is the central registry for game modules, cross-game
// Arcade Pass profiles, verified match feeds and the global leaderboard.
package hub

import (
	"chain"
	"chain/runtime"
	"strconv"
	"strings"
	"time"

	"gno.land/p/gizmo/arcade"
	"gno.land/p/nt/avl/v0"
)

const (
	MaxRecentMatches    = 50
	MaxMatchesPerPlayer = 12
	DefaultLeaderboard  = 25
	MaxDetailLen        = 96
)

var (
	admin       address
	games       avl.Tree // game ID -> arcade.GameInfo
	gameSlugs   avl.Tree // slug -> game ID
	gameModules avl.Tree // module pkgpath -> game ID
	profiles    avl.Tree // player address -> arcade.PlayerProfile
	recent      avl.Tree // zero-padded seq -> arcade.MatchRecord
	playerLog   avl.Tree // address + ":" + zero-padded seq -> arcade.MatchRecord
	nextSeq     int64
	totalRounds int64
	totalWager  int64
	totalPaid   int64
)

func init(cur realm) {
	// During initialization the previous realm is the publisher (the EOA
	// that deployed this realm).
	admin = cur.Previous().Address()
}

// Admin returns the address allowed to register or pause game modules.
func Admin() address {
	return admin
}

// ClaimAdmin bootstraps the admin when this realm is loaded without a
// publishing transaction (unit-test VMs). On-chain init always captures
// the deployer, so this path is unreachable in production.
func ClaimAdmin(cur realm) {
	if admin.String() != "" {
		panic("hub: admin already set")
	}
	admin = cur.Previous().Address()
}

func padSeq(seq int64) string {
	raw := strconv.FormatInt(seq, 10)
	pad := ""
	for i := len(raw); i < 10; i++ {
		pad = pad + "0"
	}
	return pad + raw
}

func assertAdmin(cur realm) {
	if cur.Previous().Address() != admin {
		panic("hub: admin only")
	}
}

func registerGame(info arcade.GameInfo) {
	info.ID = strings.TrimSpace(info.ID)
	info.Slug = strings.TrimSpace(info.Slug)
	info.ModulePath = strings.TrimSpace(info.ModulePath)
	info.Name = strings.TrimSpace(info.Name)
	if info.ID == "" || info.Slug == "" || info.ModulePath == "" || info.Name == "" {
		panic("hub: id, slug, name and module path are required")
	}
	if strings.Contains(info.ID, ":") || strings.Contains(info.Slug, ":") {
		panic("hub: id and slug cannot contain ':'")
	}
	if games.Get(info.ID) != nil {
		panic("hub: game id already registered")
	}
	if gameSlugs.Get(info.Slug) != nil {
		panic("hub: slug already registered")
	}
	if gameModules.Get(info.ModulePath) != nil {
		panic("hub: module already registered")
	}
	if info.MinWager < 0 || info.MaxWager < info.MinWager {
		panic("hub: invalid wager bounds")
	}
	info.Active = true
	info.RegisteredAt = time.Now().Unix()
	games.Set(info.ID, info)
	gameSlugs.Set(info.Slug, info.ID)
	gameModules.Set(info.ModulePath, info.ID)
	chain.Emit("game_registered", "id", info.ID, "slug", info.Slug, "module", info.ModulePath)
}

// RegisterGame adds a game module to the arcade registry. Only the hub
// admin (the Gizmo deployer) may register modules; permissionless creator
// submissions arrive in a later phase with fee sharing.
func RegisterGame(cur realm, info arcade.GameInfo) {
	assertAdmin(cur)
	registerGame(info)
}

// RegisterGameSimple is a flat-argument wrapper around RegisterGame for
// CLI deployment scripts: gnokey maketx call -args cannot encode structs.
func RegisterGameSimple(cur realm, id, slug, name, tagline, modulePath, category string, minWager, maxWager int64) {
	assertAdmin(cur)
	registerGame(arcade.GameInfo{
		ID:         id,
		Slug:       slug,
		Name:       name,
		Tagline:    tagline,
		ModulePath: modulePath,
		Category:   category,
		MinWager:   minWager,
		MaxWager:   maxWager,
	})
}

// SetGameActive pauses or resumes a registered module.
func SetGameActive(cur realm, gameID string, active bool) {
	assertAdmin(cur)
	val := games.Get(gameID)
	if val == nil {
		panic("hub: unknown game")
	}
	info := val.(arcade.GameInfo)
	info.Active = active
	games.Set(gameID, info)
}

func sanitizeDetail(detail string) string {
	detail = strings.ReplaceAll(detail, "\n", " ")
	detail = strings.ReplaceAll(detail, "\r", " ")
	detail = strings.ReplaceAll(detail, "|", "/")
	if len(detail) > MaxDetailLen {
		detail = detail[:MaxDetailLen]
	}
	return detail
}

// RecordMatch is the single write path for verified game outcomes. Only a
// registered, active game module can call it: the hub authenticates the
// caller by its realm package path, never by an argument.
func RecordMatch(cur realm, rec arcade.MatchRecord) {
	callerPath := cur.Previous().PkgPath()
	if callerPath == "" {
		panic("hub: only registered game modules can record matches")
	}
	gameIDVal := gameModules.Get(callerPath)
	if gameIDVal == nil {
		panic("hub: unauthorized module: " + callerPath)
	}
	gameID := gameIDVal.(string)
	info := games.Get(gameID).(arcade.GameInfo)
	if !info.Active {
		panic("hub: game module is paused")
	}

	playerAddr := rec.Player.String()
	if playerAddr == "" {
		panic("hub: missing player address")
	}
	if rec.Outcome != arcade.OutcomeWin && rec.Outcome != arcade.OutcomeLoss && rec.Outcome != arcade.OutcomePush {
		panic("hub: invalid outcome")
	}
	if rec.Wager < 0 || rec.Payout < 0 {
		panic("hub: negative wager or payout")
	}
	if rec.Outcome == arcade.OutcomeLoss && rec.Payout != 0 {
		panic("hub: a losing round must pay zero")
	}
	if rec.Wager > 0 && rec.Outcome == arcade.OutcomeWin && rec.Payout == 0 {
		panic("hub: a winning wager must pay out")
	}

	practice := rec.Wager == 0
	seq := nextSeq
	nextSeq = nextSeq + 1
	rec.Seq = seq
	rec.GameID = gameID
	rec.Practice = practice
	rec.Detail = sanitizeDetail(rec.Detail)
	rec.Height = runtime.ChainHeight()

	prof := arcade.PlayerProfile{Address: rec.Player}
	if val := profiles.Get(playerAddr); val != nil {
		prof = val.(arcade.PlayerProfile)
	}
	prof.Address = rec.Player
	xpGain := int64(0)
	if practice {
		prof.PracticeGames = prof.PracticeGames + 1
	} else {
		prof.GamesPlayed = prof.GamesPlayed + 1
		switch rec.Outcome {
		case arcade.OutcomeWin:
			prof.Wins = prof.Wins + 1
			prof.Streak = prof.Streak + 1
			if prof.Streak > prof.BestStreak {
				prof.BestStreak = prof.Streak
			}
		case arcade.OutcomeLoss:
			prof.Losses = prof.Losses + 1
			prof.Streak = 0
		case arcade.OutcomePush:
			prof.Pushes = prof.Pushes + 1
		}
		xpGain = arcade.XPFor(rec.Outcome, rec.Wager, false)
		prof.XP = prof.XP + xpGain
		prof.Wagered = prof.Wagered + rec.Wager
		prof.Won = prof.Won + rec.Payout
	}
	prof.LastPlayed = time.Now().Unix()
	profiles.Set(playerAddr, prof)

	// Store the record only after the profile update so the stored copy
	// carries the hub-assigned sequence, height and practice flag.
	recent.Set(padSeq(seq), rec)
	if recent.Size() > MaxRecentMatches {
		oldest := ""
		recent.Iterate("", "", func(key string, _ any) bool {
			oldest = key
			return true
		})
		if oldest != "" {
			recent.Remove(oldest)
		}
	}

	logPrefix := playerAddr + ":"
	logEnd := playerAddr + ";"
	playerLog.Set(logPrefix+padSeq(seq), rec)
	count := 0
	oldestLogKey := ""
	playerLog.Iterate(logPrefix, logEnd, func(key string, _ any) bool {
		if strings.HasPrefix(key, logPrefix) {
			count = count + 1
			if oldestLogKey == "" {
				oldestLogKey = key
			}
		}
		return false
	})
	if count > MaxMatchesPerPlayer && oldestLogKey != "" {
		playerLog.Remove(oldestLogKey)
	}

	totalRounds = totalRounds + 1
	totalWager = totalWager + rec.Wager
	totalPaid = totalPaid + rec.Payout

	chain.Emit("match_recorded",
		"player", playerAddr,
		"game", gameID,
		"outcome", rec.Outcome,
		"wager", strconv.FormatInt(rec.Wager, 10),
		"payout", strconv.FormatInt(rec.Payout, 10),
		"xp", strconv.FormatInt(xpGain, 10),
	)
}

// HubStats is the aggregate arcade dashboard snapshot.
type HubStats struct {
	Games       int
	ActiveGames int
	Players     int
	Rounds      int64
	Wagered     int64
	PaidOut     int64
	TotalXP     int64
}

// GetStats returns aggregate hub statistics.
func GetStats() HubStats {
	st := HubStats{
		Games:   games.Size(),
		Players: profiles.Size(),
		Rounds:  totalRounds,
		Wagered: totalWager,
		PaidOut: totalPaid,
	}
	games.Iterate("", "", func(_ string, val any) bool {
		if val.(arcade.GameInfo).Active {
			st.ActiveGames = st.ActiveGames + 1
		}
		return false
	})
	profiles.Iterate("", "", func(_ string, val any) bool {
		st.TotalXP = st.TotalXP + val.(arcade.PlayerProfile).XP
		return false
	})
	return st
}

// GetGames returns every registered game module ordered by ID.
func GetGames() []arcade.GameInfo {
	out := []arcade.GameInfo{}
	games.Iterate("", "", func(_ string, val any) bool {
		out = append(out, val.(arcade.GameInfo))
		return false
	})
	return out
}

// GetGame looks up a registered game by ID.
func GetGame(id string) (arcade.GameInfo, bool) {
	val := games.Get(id)
	if val == nil {
		return arcade.GameInfo{}, false
	}
	return val.(arcade.GameInfo), true
}

// GetGameBySlug looks up a registered game by its URL slug.
func GetGameBySlug(slug string) (arcade.GameInfo, bool) {
	idVal := gameSlugs.Get(slug)
	if idVal == nil {
		return arcade.GameInfo{}, false
	}
	return GetGame(idVal.(string))
}

// GetPlayer returns the Arcade Pass for an address.
func GetPlayer(addr address) (arcade.PlayerProfile, bool) {
	val := profiles.Get(addr.String())
	if val == nil {
		return arcade.PlayerProfile{}, false
	}
	return val.(arcade.PlayerProfile), true
}

func leaderboardBefore(a, b arcade.LeaderboardEntry) bool {
	if a.XP != b.XP {
		return a.XP > b.XP
	}
	if a.Wins != b.Wins {
		return a.Wins > b.Wins
	}
	if a.BestStreak != b.BestStreak {
		return a.BestStreak > b.BestStreak
	}
	return strings.Compare(a.Address.String(), b.Address.String()) < 0
}

// GetLeaderboard ranks live-play profiles by XP, wins, best streak and
// address (deterministic tie-breaking).
func GetLeaderboard(limit int) []arcade.LeaderboardEntry {
	if limit <= 0 {
		limit = DefaultLeaderboard
	}
	if limit > 100 {
		limit = 100
	}
	entries := []arcade.LeaderboardEntry{}
	profiles.Iterate("", "", func(_ string, val any) bool {
		p := val.(arcade.PlayerProfile)
		if p.GamesPlayed > 0 {
			entries = append(entries, arcade.LeaderboardEntry{
				Address:     p.Address,
				XP:          p.XP,
				GamesPlayed: p.GamesPlayed,
				Wins:        p.Wins,
				WinRateBps:  arcade.WinRateBps(p.Wins, p.GamesPlayed),
				BestStreak:  p.BestStreak,
			})
		}
		return false
	})
	// Insertion sort: the profile set is small and this keeps ordering
	// fully deterministic without extra dependencies.
	for i := 1; i < len(entries); i++ {
		item := entries[i]
		j := i - 1
		for j >= 0 && leaderboardBefore(item, entries[j]) {
			entries[j+1] = entries[j]
			j = j - 1
		}
		entries[j+1] = item
	}
	if len(entries) > limit {
		entries = entries[:limit]
	}
	for i := 0; i < len(entries); i++ {
		entries[i].Rank = i + 1
	}
	return entries
}

// GetRecentMatches returns the newest settled rounds first.
func GetRecentMatches(limit int) []arcade.MatchRecord {
	if limit <= 0 {
		limit = 20
	}
	out := []arcade.MatchRecord{}
	recent.ReverseIterate("", "", func(_ string, val any) bool {
		out = append(out, val.(arcade.MatchRecord))
		return len(out) >= limit
	})
	return out
}

// GetPlayerMatches returns a player's newest settled rounds first.
func GetPlayerMatches(addr address, limit int) []arcade.MatchRecord {
	if limit <= 0 {
		limit = MaxMatchesPerPlayer
	}
	addrStr := addr.String()
	out := []arcade.MatchRecord{}
	playerLog.ReverseIterate(addrStr+":", addrStr+";", func(_ string, val any) bool {
		out = append(out, val.(arcade.MatchRecord))
		return len(out) >= limit
	})
	return out
}
