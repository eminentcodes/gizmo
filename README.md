# Gizmo

**Insert coin. Play on-chain.**

Gizmo is a modular on-chain arcade built for Gno.land. Players use one persistent Arcade Pass across instant mini-games, while game modules plug into a shared registry, XP curve, leaderboard, match feed and payout flow instead of rebuilding that plumbing for every game.

The first cabinet is **Gizmo Cards**, a 30-second Blackjack realm where every shuffle, card draw, hand evaluation and payout is deterministic and replayable on-chain.

## Current Status

- **Contracts:** shared `arcade` package, central `hub` realm and flagship `cards` realm are implemented and covered by Gno unit tests.
- **Frontend:** Next.js App Router app with landing/lobby, Blackjack table, leaderboard and Arcade Pass profile routes. A header network switcher toggles between Gno Mainnet and Onyx Testnet, persists the choice in `localStorage`, and sends every read and transaction to the selected network's RPC and realm paths. Adena wallet connection and on-chain calls are wired, with a local demo table and clearly labeled preview data when RPC or deployed realms are unavailable.
- **Deployment:** `scripts/deploy.ps1` stages, deploys, registers and funds the three packages for Onyx testnet or mainnet.
- **Not yet deployed from this workspace:** no mainnet address is claimed here. Until `NEXT_PUBLIC_HUB_REALM` and `NEXT_PUBLIC_CARDS_REALM` point at your live packages, the lobby, leaderboard and profile pages show **Preview data**, and the Cards route uses its local demo engine.

## What Is In This Repository

```text
gno.land/
  p/gizmo/arcade/       Shared types, outcome constants and XP rules
  r/gizmo/hub/          Game registry, Arcade Pass profiles, leaderboard and match feeds
  r/gizmo/cards/        Gizmo Cards: on-chain Blackjack, shuffle verification and house bankroll
web/
  app/                  Landing/lobby, /play/cards, /leaderboard, /profile/[address]
  components/           Landing sections, wallet controls, table arena, verifier and UI primitives
  lib/                  RPC client, Adena wrapper, shared Blackjack engine, preview fixtures and formatters
scripts/
  deploy.ps1            Namespace-aware deployment, registration and house funding
gnowork.toml            Gno workspace marker for local package resolution
```

## Product Routes

| Route | Purpose |
| --- | --- |
| `/` | Marketing hero, interactive demo table, arcade floor, fairness explainer, live floor and builder guide |
| `/play/cards` | Playable Blackjack table with practice/live controls, shuffle verifier and house snapshot |
| `/leaderboard` | Global ranking ordered by XP, wins, best streak and address tie-break |
| `/profile/[address]` | Arcade Pass stats, round distribution and verified match history |

## How It Works

### 1. Shared Package: `gno.land/p/gizmo/arcade`

Defines the cross-realm data model:

- `GameInfo`: game ID, slug, name, tagline, module path, category, wager bounds and active flag.
- `MatchRecord`: player, outcome, wager, payout, practice flag, detail, block height and hub-assigned sequence.
- `PlayerProfile`: live/practice games, wins, losses, pushes, XP, wagered, won, current streak and best streak.
- `LeaderboardEntry`: rank, address, XP, games, wins, win-rate basis points and best streak.

XP is awarded by the hub after a settled round:

| Outcome | XP |
| --- | --- |
| Win | 35 + wager bonus |
| Push | 15 + wager bonus |
| Loss | 10 + wager bonus |
| Practice round | 0 |

The wager bonus is `floor(wager / 1,000,000)` XP (1 XP per 1 GNO wagered), capped at +10 XP. Practice rounds never earn XP and never appear on the leaderboard.

### 2. Central Hub: `gno.land/r/gizmo/hub`

- Stores registered games, slugs, module paths, profiles, recent matches and per-player history in deterministic `avl.Tree` maps.
- `RegisterGame` and `RegisterGameSimple` are admin-only. `RegisterGameSimple` takes flat arguments so deployment scripts can call it through `gnokey maketx call`; `RegisterGame` accepts the typed `arcade.GameInfo` struct.
- `GetLeaderboard` orders profiles by XP, then wins, then best streak, then address. Only profiles with live rounds are ranked.
- Recent matches are capped at 50 globally and 12 per player. `RecordMatch` validates outcomes, wagers and payouts before updating profiles.
- **Caller authentication:** a game realm cannot claim another game's identity. `RecordMatch` reads `cur.Previous().PkgPath()` and requires it to map to an active registered module. Player and game IDs are never trusted from arguments.
- Exposes JSON views used by the frontend (`GetStatsJSON`, `GetGamesJSON`, `GetLeaderboardJSON`, `GetRecentMatchesJSON`, `GetPlayerJSON`, `GetPlayerMatchesJSON`) plus gnoweb `Render` pages for the dashboard, games, matches and player passes.

### 3. Flagship Cabinet: `gno.land/r/gizmo/cards`

Gizmo Cards is a complete Blackjack module:

- **Modes:** practice (`0` wager, no coins sent, no XP) or live wager in `ugnot`.
- **Wager range:** `0.1` to `10` GNO (`100,000` to `10,000,000` ugnot). The house bankroll must cover at least `1.5x` the wager before a live hand starts.
- **Rules:** player and dealer receive two cards; natural Blackjack pays `2.5x`; any other win pays `2x`; push returns the stake; loss pays `0`; dealer stands on all `17`, including soft `17`.
- **Settlement:** winning hands are paid automatically in the settling transaction through Gno's native banker from the realm to the player. There is no withdrawal queue.
- **Storage hygiene:** the active hand is removed from `activeGames` when it settles; the compact settled hand lives in `finished`, and cards are stored as single-byte integers `0..51` (`suit * 13 + rankIndex`).
- **House controls:** `FundHouse` accepts attached `ugnot`; `WithdrawHouse(amount)` is admin-only and checks available bankroll.

#### Provable fairness

1. On `StartGame`, the realm builds the seed from:

   ```text
   clientSeed | player | height | unixNano | nonce
   ```

2. The payload is hashed with 64-bit FNV-1a (a zero hash maps to `1`), then passed to SplitMix64 driving a Fisher-Yates shuffle over a fresh 52-card deck.
3. Cards are popped from the end of the shuffled deck in the order: player card 1, dealer upcard, player card 2, dealer hole card. Hits and dealer draws continue from that same deck.
4. While a hand is live, `GetGameJSON` hides the dealer hole card and never exposes the seed, client seed or remaining deck.
5. When the hand settles, `GetGameJSON` reveals the seed (serialized as a decimal string so full `uint64` precision survives JSON), the client seed, every card and the remaining deck.
6. The browser verifier (`web/lib/blackjack.ts`) reimplements the same BigInt SplitMix64 and Fisher-Yates shuffle, calls `SolveDeck(seed)` locally and checks the reconstructed deal order plus the remaining deck against the revealed state. The on-chain `SolveDeck(seed)` returns the same deck.

Gno unit tests cover shuffle determinism, seed derivation, hand values, soft hands/naturals, payouts, practice and live rounds, natural payouts, dealer busts, access guards and house funding/withdrawal.

## Frontend

Built with Next.js App Router, TypeScript, Tailwind CSS, `lucide-react`, local Fontsource fonts and `canvas-confetti` for wins.

### Modes and data sources

- **Network switcher:** the header toggle (desktop) and mobile menu (narrow screens) switch between **Mainnet** (`gnoland-1`) and **Testnet** (`onyx-1`). The selection is saved in `localStorage` under `gizmo.network`, all chain reads use the selected RPC and realm paths, pages refetch on switch, and Cards transactions target the selected `cardsRealm`. Adena must be on the matching chain before sending a transaction; the UI displays the active chain ID for that reason.
- **Preview fallback:** no backend or indexer is required. Read calls use JSON-RPC `vm/qeval_json` with a `vm/qeval` fallback. If the RPC or realm cannot be reached, the lobby, leaderboard and profile pages fall back to sample records marked **Preview data**.
- **Cards demo:** the `/play/cards` table is playable without a wallet. It uses the same rules, XP-free practice mode, payout math and shuffle algorithm as the realm, clearly labeled as demo play.
- **On-chain play:** when an Adena wallet is connected and both `GetHouseJSON` and `GetGameJSON` answer from the configured cards realm, the table switches to on-chain mode. `StartGame`, `Hit` and `Stand` are sent through Adena `DoContract` and the page polls for the updated state.
- **No database:** player profiles, history and leaderboards are read directly from the hub realm.

### Environment variables

Copy `web/.env.local.example` to `web/.env.local` and adjust as needed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_DEFAULT_NETWORK` | `mainnet` | Network selected before the user chooses in the toggle (`mainnet` or `testnet`) |
| `NEXT_PUBLIC_GNO_RPC_URL` | `https://rpc.gno.land` | JSON-RPC endpoint used for reads and Adena target network |
| `NEXT_PUBLIC_ARCADE_PKG` | `gno.land/p/gizmo/arcade` | Shared package path shown in docs links |
| `NEXT_PUBLIC_HUB_REALM` | `gno.land/r/gizmo/hub` | Hub realm queried for stats, leaderboard and profiles |
| `NEXT_PUBLIC_CARDS_REALM` | `gno.land/r/gizmo/cards` | Cards realm called for table state and gameplay transactions |
| `NEXT_PUBLIC_GNOBWEB_URL` | `https://gno.land` | Base URL for gnoweb source/realm links |
| `NEXT_PUBLIC_CHAIN_ID` | `gnoland-1` | Chain ID shown in the UI and used for network consistency |
| `NEXT_PUBLIC_APP_NAME` | `Gizmo Arcade` | App name sent to Adena when establishing a connection |
| `NEXT_PUBLIC_TESTNET_GNO_RPC_URL` | `https://rpc.onyx.testnets.gno.land:443` | Onyx testnet JSON-RPC endpoint |
| `NEXT_PUBLIC_TESTNET_ARCADE_PKG` | `gno.land/p/gizmo/arcade` | Testnet shared package path |
| `NEXT_PUBLIC_TESTNET_HUB_REALM` | `gno.land/r/gizmo/hub` | Testnet hub realm queried for stats, leaderboard and profiles |
| `NEXT_PUBLIC_TESTNET_CARDS_REALM` | `gno.land/r/gizmo/cards` | Testnet cards realm called for table state and gameplay |
| `NEXT_PUBLIC_TESTNET_GNOBWEB_URL` | `https://latest.testnets.gno.land` | Testnet gnoweb base for source/realm links |
| `NEXT_PUBLIC_TESTNET_CHAIN_ID` | `onyx-1` | Testnet chain ID shown in the UI |
| `NEXT_PUBLIC_TESTNET_APP_NAME` | `Gizmo Arcade` | Testnet app name sent to Adena |

For an address-namespace deployment, update the package paths to the values printed by `scripts/deploy.ps1` and rebuild the frontend. The script prints the mainnet block for `-Network mainnet` and the `NEXT_PUBLIC_TESTNET_*` block for `-Network onyx`. Mainnet is not deployed from this workspace; with the default paths, Mainnet mode shows **Preview data** until live mainnet packages are configured.

## Local Development

### Prerequisites

- Gno toolchain (`gno`, `gnokey`, optionally `gnodev`) from the Gno monorepo.
- Node.js 20+ and npm.
- Adena browser extension for real on-chain transactions.

### 1. Run contract tests

From the repository root:

```bash
gno test -v ./gno.land/p/gizmo/arcade ./gno.land/r/gizmo/hub ./gno.land/r/gizmo/cards
gno fmt -w ./gno.land/p/gizmo/arcade ./gno.land/r/gizmo/hub ./gno.land/r/gizmo/cards
```

The workspace `gnowork.toml` links the local packages. Tests also import `gno.land/p/nt/avl/v0` and `gno.land/p/nt/testutils/v0`. This workspace has those modules cached under `.gno-deps/`; on a fresh machine run `gno mod download` or copy those two modules from the Gno monorepo's `examples/` tree into `.gno-deps/gno.land/p/nt/` if dependency resolution cannot reach the network.

### 2. Run the web app

```bash
cd web
npm install
cp .env.local.example .env.local    # Windows PowerShell: Copy-Item .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Production checks:

```bash
cd web
npm run typecheck
npm run build
npm start
```

If the configured RPC or realms cannot be reached, read-only pages show **Preview data** after the RPC timeout. The demo table and shuffle verifier remain fully usable.

## Deploying To Gno.land

### Network facts to verify before deploying

Network parameters change over time. Confirm the active RPC, chain ID and package policy on `docs.gno.land` before broadcasting.

- **Mainnet:** chain ID `gnoland-1`, RPC `https://rpc.gno.land:443` (browser RPC `https://rpc.gno.land`). Mainnet launched with no faucet and uses the GNOT allocation/unlock process; you need spendable GNOT for gas and storage deposits.
- **Onyx testnet:** chain ID `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`. Get test `ugnot` from `https://faucet.gno.land` by selecting the current testnet.
- **Packages are inert on submission:** mainnet and Onyx run `code_submission_policy=inert`. `addpkg` stores a package but it cannot be imported or executed until an address listed in `pkg_approvers` enables it. Check with:

  ```bash
  gnokey query params/vm:p:code_submission_policy -remote https://rpc.onyx.testnets.gno.land:443
  ```

  `scripts/deploy.ps1` polls `vm/qpkgmeta_json`, waits for each package to become `live`, and resumes safely after approval. If approval takes longer than the wait window, interrupt and re-run the same command later: live packages are skipped and inert packages are not resubmitted.

### Namespaces

Gno.land's permissionless namespace is the deployer's `g1...` address. A deployment therefore lands at:

```text
gno.land/p/<g1-address>/gizmo/arcade
gno.land/r/<g1-address>/gizmo/hub
gno.land/r/<g1-address>/gizmo/cards
```

The deploy script copies the three packages to a temporary staging directory and rewrites their module paths, imports and gnoweb links to the selected namespace, so the repository stays testable under its local `gizmo` paths while the on-chain deployment uses your address namespace. A named namespace such as `gizmo` currently requires `-AllowNamedNamespace` and must actually be controlled by the signing key.

### Deployment workflow

The script requires a `gnokey` key name and a namespace. It deploys `arcade`, waits for it to be live, deploys `hub`, waits, deploys `cards`, waits, then registers cards with the hub using `RegisterGameSimple` and funds the house with `FundHouse`.

1. Stage and inspect every command without sending anything:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 `
     -Key gizmo-deployer `
     -Namespace g1yourdeployeraddress... `
     -Network onyx `
     -DryRun
   ```

2. Broadcast to Onyx:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 `
     -Key gizmo-deployer `
     -Namespace g1yourdeployeraddress... `
     -Network onyx
   ```

3. Broadcast to mainnet (requires `-Force` after a dry run):

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 `
     -Key gizmo-deployer `
     -Namespace g1yourdeployeraddress... `
     -Network mainnet -Force
   ```

PowerShell Core users can run `pwsh ./scripts/deploy.ps1 ...` directly. `-ExecutionPolicy Bypass` is only needed on Windows systems that block local scripts.

Useful options:

- `-HouseFundGno 20` (default): sends 20 GNO to `FundHouse`. A 10 GNO max wager requires at least 15 GNO of bankroll. Use `-HouseFundGno 0` or `-SkipFundHouse` to skip funding.
- `-SkipRegister`: skip the `RegisterGameSimple` call if the game is already registered.
- `-ApprovalTimeoutSeconds 300`: how long to wait per inert package for approval.
- `-Gnokey <path>`: use a specific `gnokey` binary.
- `-KeyHome <path>`: use an isolated gnokey home directory for the signing key.
- `-KeyPasswordFile <path>`: read the key password from a file and pass `-insecure-password-stdin` to `maketx` for noninteractive runs. Keep this file out of version control.
- `-Remote`, `-ChainId`, `-GnowebUrl`: override network presets.
- `-DeployGasWanted`, `-CallGasWanted`, `-DeployGasFeeUgnot`, `-CallGasFeeUgnot`, `-MaxDepositUgnot`: override gas/deposit defaults. By default the script queries `auth/gasprice` and adds 25% headroom.
- Game registration defaults match the cards realm constants: ID/slug `cards`, category `Cards`, wager range `100000` to `10000000` ugnot. If you change the constants in `cards.gno`, pass matching `-MinWagerUgnot` and `-MaxWagerUgnot`.

After deployment, place the environment block printed by the script into `web/.env.local` (including `NEXT_PUBLIC_DEFAULT_NETWORK`, the RPC URL, three package paths and chain ID), then rebuild or redeploy the frontend. Onyx output uses `NEXT_PUBLIC_TESTNET_*` variables so both networks can coexist in one build; set `NEXT_PUBLIC_DEFAULT_NETWORK=testnet` to open on Onyx by default. The deploy script's final queries print `GetGamesJSON` from the hub and `GetHouseJSON` from cards so you can confirm registration and bankroll state.

Storage deposits are charged per byte (default storage price `100 ugnot/byte`), so each `addpkg` locks GNOT in addition to gas. `-max-deposit` caps the amount a transaction may lock; the default cap in the script matches the chain default of `100000000ugnot`.

## Design Notes And Current Limits

- **Custody model:** the house bankroll is a public realm balance funded and withdrawn by the deployer admin. Solvency is checked before each live wager, but this is not a decentralized liquidity pool. Review and adjust before handling significant value.
- **Roadmap modules:** High-Low, GnoDice and Mines are represented as upcoming cabinets in the lobby; their realms are not implemented in this repository yet.
- **Leaderboard identity:** profiles and leaderboards are keyed by Gno address. There is no separate off-chain account system.
- **Preview fixtures:** sample data in `web/lib/demo.ts` exists to make design review possible without RPC. It is always labeled **Preview data** and is never written back on-chain.
- **Seed reveal timing:** the realm commits the seed when dealing and reveals it on settlement. A live hand is intentionally not verifiable until it finishes; `GetGameJSON` keeps the hole card, seed and deck sealed while `status == "player"`.

## Roadmap

- **Phase 1 (current):** Gizmo Cards on Gno.land, four-route Next.js arcade, Adena integration, deployment tooling.
- **Phase 2:** additional first-party modules (High-Low, GnoDice, Mines), streak bonuses and seasonal Arcade Pass badges.
- **Phase 3:** permissionless community game submissions with automated creator/treasury fee sharing.
