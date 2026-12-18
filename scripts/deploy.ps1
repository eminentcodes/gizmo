#requires -Version 5.1
<#
.SYNOPSIS
Deploys the Gizmo arcade package, hub realm and cards realm to Gno.land.

.DESCRIPTION
Stages the three packages with module paths rewritten under a deployer-owned
namespace, then deploys them in dependency order:

  1. gno.land/p/<namespace>/gizmo/arcade  (shared types and XP rules)
  2. gno.land/r/<namespace>/gizmo/hub     (registry, profiles, leaderboard)
  3. gno.land/r/<namespace>/gizmo/cards   (on-chain Blackjack)

It then registers cards with the hub through RegisterGameSimple and funds the
house bankroll with FundHouse.

Gno.land mainnet and Onyx run code_submission_policy=inert: addpkg stores a
package in a parked state until a pkg approver enables it. This script polls
vm/qpkgmeta_json, waits for each package to become live, and resumes safely:
re-running skips packages that are already live or keeps waiting on ones that
are already parked inert.

By default every gnokey transaction is broadcast. Use -DryRun to stage the
packages and print the exact commands without sending anything. Mainnet
broadcasts require -Force in addition to being run outside -DryRun.

.PARAMETER Key
Name of the gnokey key that signs and pays for the deployment.

.PARAMETER KeyHome
Optional gnokey home directory containing the keybase. Defaults to gnokey's
normal home. Useful for an isolated deployment key.

.PARAMETER KeyPasswordFile
Optional path to a file containing the key password. When set, maketx commands
pass -insecure-password-stdin and pipe the file's contents to gnokey so the
script can run noninteractively. Keep this file out of version control.

.PARAMETER Namespace
Namespace segment under which the packages are published. On current Gno.land,
permissionless deployments use the deployer's g1... address. Named namespaces
need -AllowNamedNamespace and must actually be owned by the signing key.

.PARAMETER Network
Preset for mainnet (gnoland-1), onyx (onyx-1) or local (dev). -Remote, -ChainId
and -GnowebUrl override the preset individually.

.PARAMETER HouseFundGno
GNO sent to FundHouse after deployment. Set to 0 or pass -SkipFundHouse to
leave the house unfunded. A 10 GNO max wager needs at least a 15 GNO bankroll.

.PARAMETER ApprovalTimeoutSeconds
How long to wait for each parked package to become live before stopping.
Interrupting is safe; re-run the script after approval and it resumes.

.EXAMPLE
  ./scripts/deploy.ps1 -Key gizmo-deployer -Namespace g1... -Network onyx -DryRun

.EXAMPLE
  ./scripts/deploy.ps1 -Key gizmo-deployer -Namespace g1... -Network onyx

.EXAMPLE
  ./scripts/deploy.ps1 -Key gizmo-deployer -Namespace g1... -Network mainnet -Force
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Key,

  [Parameter(Mandatory = $true)]
  [string]$Namespace,

  [ValidateSet("mainnet", "onyx", "local")]
  [string]$Network = "onyx",

  [string]$Remote,
  [string]$ChainId,
  [string]$GnowebUrl,
  [string]$Gnokey = "gnokey",
  [string]$KeyHome,
  [string]$KeyPasswordFile,

  [int64]$DeployGasWanted = 30000000,
  [int64]$CallGasWanted = 10000000,
  [int64]$DeployGasFeeUgnot = 0,
  [int64]$CallGasFeeUgnot = 0,
  [int64]$MaxDepositUgnot = 100000000,
  [int]$ApprovalTimeoutSeconds = 300,

  [decimal]$HouseFundGno = 20,
  [string]$GameID = "cards",
  [string]$GameSlug = "cards",
  [string]$GameName = "Gizmo Cards",
  [string]$GameTagline = "Thirty-second on-chain blackjack",
  [string]$GameCategory = "Cards",
  [int64]$MinWagerUgnot = 100000,
  [int64]$MaxWagerUgnot = 10000000,

  [switch]$SkipRegister,
  [switch]$SkipFundHouse,
  [switch]$DryRun,
  [switch]$Force,
  [switch]$AllowNamedNamespace
)

$ErrorActionPreference = "Stop"

$presets = @{
  mainnet = @{
    Remote  = "https://rpc.gno.land:443"
    ChainId = "gnoland-1"
    Gnoweb  = "https://gno.land"
  }
  onyx = @{
    Remote  = "https://rpc.onyx.testnets.gno.land:443"
    ChainId = "onyx-1"
    Gnoweb  = "https://latest.testnets.gno.land"
  }
  local = @{
    Remote  = "http://localhost:26657"
    ChainId = "dev"
    Gnoweb  = "http://localhost:8888"
  }
}

$preset = $presets[$Network]
if (-not $Remote) { $Remote = $preset.Remote }
if (-not $ChainId) { $ChainId = $preset.ChainId }
if (-not $GnowebUrl) { $GnowebUrl = $preset.Gnoweb }
$browserRpcUrl = $Remote -replace ":443$", ""

if ($Key.Trim().Length -eq 0) { throw "Key cannot be empty." }
if ($Namespace -notmatch "^g1[a-z0-9]{38}$") {
  if (-not $AllowNamedNamespace) {
    throw "Namespace '$Namespace' is not a g1 address. Gno.land's permissionless namespace is your g1 address; use -AllowNamedNamespace only if the signing key can deploy under a named namespace."
  }
  if ($Namespace -notmatch "^[a-z][a-z0-9-]{1,31}$") {
    throw "Named namespace '$Namespace' must be 2-32 lowercase letters, digits or hyphens and start with a letter."
  }
}
if ($MinWagerUgnot -lt 0 -or $MaxWagerUgnot -lt $MinWagerUgnot) {
  throw "Invalid wager bounds: MinWagerUgnot=$MinWagerUgnot MaxWagerUgnot=$MaxWagerUgnot."
}
if ($DeployGasWanted -le 0 -or $CallGasWanted -le 0) { throw "Gas wanted must be positive." }
if ($MaxDepositUgnot -le 0) { throw "MaxDepositUgnot must be positive." }
if ($ApprovalTimeoutSeconds -lt 0) { throw "ApprovalTimeoutSeconds cannot be negative." }
if (-not $DryRun -and $Network -eq "mainnet" -and -not $Force) {
  throw "Refusing to broadcast to mainnet without -Force. Run with -DryRun first, then re-run with -Force."
}
if (-not $DryRun -and -not (Get-Command $Gnokey -ErrorAction SilentlyContinue)) {
  throw "gnokey executable '$Gnokey' was not found on PATH. Install the Gno toolchain or pass -Gnokey <path>."
}
if ($KeyPasswordFile -and -not (Test-Path -LiteralPath $KeyPasswordFile)) {
  throw "KeyPasswordFile not found: $KeyPasswordFile"
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$arcadePath = "gno.land/p/$Namespace/gizmo/arcade"
$hubPath = "gno.land/r/$Namespace/gizmo/hub"
$cardsPath = "gno.land/r/$Namespace/gizmo/cards"

$stamp = [DateTime]::UtcNow.ToString("yyyyMMdd-HHmmss")
$stageRoot = Join-Path ([IO.Path]::GetTempPath()) "gizmo-deploy-$stamp-$($PID)"
if (Test-Path -LiteralPath $stageRoot) {
  throw "Staging directory already exists: $stageRoot"
}
New-Item -ItemType Directory -Path $stageRoot | Out-Null

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$replacements = @(
  @("gno.land/p/gizmo/arcade", $arcadePath),
  @("gno.land/r/gizmo/hub", $hubPath),
  @("gno.land/r/gizmo/cards", $cardsPath),
  @("/r/gizmo/hub", "/r/$Namespace/gizmo/hub"),
  @("/r/gizmo/cards", "/r/$Namespace/gizmo/cards")
)

function Stage-Package {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$SourceRelative,
    [Parameter(Mandatory = $true)][string]$ModulePath
  )
  $source = Join-Path $repoRoot (Join-Path "gno.land" $SourceRelative)
  if (-not (Test-Path -LiteralPath $source)) {
    throw "Missing source package directory: $source"
  }
  $destination = Join-Path $stageRoot $Name
  New-Item -ItemType Directory -Path $destination | Out-Null
  $files = @(Get-ChildItem -LiteralPath $source -Filter "*.gno" | Where-Object { $_.Name -notlike "*_test.gno" })
  if ($files.Count -eq 0) { throw "No deployable .gno files found in $source" }

  foreach ($file in $files) {
    $text = [IO.File]::ReadAllText($file.FullName)
    foreach ($pair in $replacements) {
      $text = $text.Replace($pair[0], $pair[1])
    }
    [IO.File]::WriteAllText((Join-Path $destination $file.Name), $text, $utf8NoBom)
  }

  $gnomod = "module = `"$ModulePath`"`ngno = `"0.9`"`n"
  [IO.File]::WriteAllText((Join-Path $destination "gnomod.toml"), $gnomod, $utf8NoBom)
  Write-Host "  staged $Name ($($files.Count) files) -> $destination"
}

function Quote-Arg {
  param([string]$Value)
  if ($Value -match "^[A-Za-z0-9_./:=+,-]+$") { return $Value }
  return '"' + ($Value -replace '"', '\"') + '"'
}

function Write-GnokeyPreview {
  param([string]$Verb, [string[]]$TxArgs)
  $rendered = ($TxArgs | ForEach-Object { Quote-Arg $_ }) -join " "
  Write-Host "> $Gnokey maketx $Verb $rendered" -ForegroundColor Cyan
}

$script:gasRate = @{ Gas = [int64]1000; Price = [int64]1; Source = "floor fallback" }
$script:gnokeyBaseArgs = @()
if ($KeyHome) { $script:gnokeyBaseArgs += @("-home", $KeyHome) }

if (Get-Command $Gnokey -ErrorAction SilentlyContinue) {
  try {
    $gasRaw = & $Gnokey @script:gnokeyBaseArgs query auth/gasprice -remote $Remote 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0) {
      $gasMatch = [regex]::Match($gasRaw, '"gas"\s*:\s*"?(\d+)"?')
      $priceMatch = [regex]::Match($gasRaw, '"price"\s*:\s*"(\d+)ugnot"')
      if ($gasMatch.Success -and $priceMatch.Success) {
        $gasUnits = [int64]$gasMatch.Groups[1].Value
        $priceUgnot = [int64]$priceMatch.Groups[1].Value
        if ($gasUnits -gt 0 -and $priceUgnot -gt 0) {
          $script:gasRate = @{ Gas = $gasUnits; Price = $priceUgnot; Source = "queried from $Remote" }
        }
      }
    }
  } catch {
    Write-Warning "Could not query auth/gasprice; using the 1ugnot/1000 gas floor."
  }
}

function Get-GasFeeUgnot {
  param([int64]$GasWanted)
  # Add 25% headroom so a small gas-price move between query and broadcast
  # does not underpay the network.
  $fee = [int64][Math]::Ceiling([double]$GasWanted * [double]$script:gasRate.Price / [double]$script:gasRate.Gas * 1.25)
  if ($fee -lt 1) { $fee = 1 }
  return $fee
}

$deployGasFee = if ($DeployGasFeeUgnot -gt 0) { $DeployGasFeeUgnot } else { Get-GasFeeUgnot -GasWanted $DeployGasWanted }
$callGasFee = if ($CallGasFeeUgnot -gt 0) { $CallGasFeeUgnot } else { Get-GasFeeUgnot -GasWanted $CallGasWanted }

function Invoke-GnokeyTx {
  param([string]$Verb, [string[]]$TxArgs)
  Write-Host ""
  Write-GnokeyPreview -Verb $Verb -TxArgs $TxArgs
  if ($DryRun) { return }
  $fullArgs = $script:gnokeyBaseArgs + @("maketx", $Verb) + $TxArgs
  if ($KeyPasswordFile) {
    $fullArgs += "-insecure-password-stdin"
    $password = (Get-Content -LiteralPath $KeyPasswordFile -Raw).TrimEnd("`r", "`n")
    $output = $password | & $Gnokey @fullArgs 2>&1 | Out-String
  } else {
    $output = & $Gnokey @fullArgs 2>&1 | Out-String
  }
  $code = $LASTEXITCODE
  if ($output.Trim().Length -gt 0) { Write-Host $output.Trim() }
  if ($code -ne 0) { throw "gnokey maketx $Verb failed with exit code $code" }
}

function Get-PackageStatus {
  param([string]$PkgPath)
  $raw = & $Gnokey @script:gnokeyBaseArgs query vm/qpkgmeta_json -data $PkgPath -remote $Remote 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) { return "unknown" }
  if ($raw -match '"status"\s*:\s*"live"') { return "live" }
  if ($raw -match '"status"\s*:\s*"inert"') { return "inert" }
  if ($raw -match '"status"\s*:\s*"absent"') { return "absent" }
  return "unknown"
}

function Wait-PackageLive {
  param([string]$PkgPath)
  $deadline = (Get-Date).AddSeconds($ApprovalTimeoutSeconds)
  $lastStatus = ""
  while ($true) {
    $status = Get-PackageStatus -PkgPath $PkgPath
    if ($status -eq "live") {
      Write-Host "  $PkgPath is live." -ForegroundColor Green
      return $true
    }
    if ($status -ne $lastStatus) {
      if ($status -eq "inert") {
        Write-Host "  $PkgPath is parked inert. Waiting for a pkg approver to enable it..." -ForegroundColor Yellow
        Write-Host "  Interrupting is safe: re-run this script later and it will resume from this package."
      } elseif ($status -eq "absent") {
        Write-Host "  $PkgPath is not visible yet. Waiting for the next block..."
      } else {
        Write-Host "  Package status for $PkgPath is not readable yet. Retrying..."
      }
      $lastStatus = $status
    }
    if ((Get-Date) -ge $deadline) { return $false }
    Start-Sleep -Seconds 4
  }
}

function Deploy-Package {
  param(
    [string]$Label,
    [string]$PkgPath,
    [string]$PkgDir
  )
  Write-Host ""
  Write-Host "== $Label -> $PkgPath ==" -ForegroundColor White
  $addArgs = @(
    "-pkgpath", $PkgPath,
    "-pkgdir", $PkgDir,
    "-gas-fee", "${deployGasFee}ugnot",
    "-gas-wanted", "$DeployGasWanted",
    "-max-deposit", "${MaxDepositUgnot}ugnot",
    "-chainid", $ChainId,
    "-remote", $Remote,
    $Key
  )
  if ($DryRun) {
    Invoke-GnokeyTx -Verb "addpkg" -TxArgs $addArgs
    return
  }

  $status = Get-PackageStatus -PkgPath $PkgPath
  if ($status -eq "live") {
    Write-Host "  Already live; skipping addpkg." -ForegroundColor Green
    return
  }
  if ($status -eq "inert") {
    Write-Host "  Already submitted and parked inert; not resubmitting." -ForegroundColor Yellow
  } else {
    Invoke-GnokeyTx -Verb "addpkg" -TxArgs $addArgs
  }

  if (-not (Wait-PackageLive -PkgPath $PkgPath)) {
    throw "Timed out waiting for $PkgPath to become live. If it is parked inert, ask the chain's pkg approver to enable it, then re-run this script to resume."
  }
}

Write-Host ""
Write-Host "GIZMO DEPLOYMENT" -ForegroundColor Green
Write-Host "  Network:   $Network ($ChainId)"
Write-Host "  RPC:       $Remote"
Write-Host "  Namespace: $Namespace"
Write-Host "  Arcade:    $arcadePath"
Write-Host "  Hub:       $hubPath"
Write-Host "  Cards:     $cardsPath"
Write-Host "  Mode:      $(if ($DryRun) { 'DRY RUN - nothing will be sent' } else { 'BROADCAST' })"
Write-Host "  Gas rate:  $($script:gasRate.Price)ugnot / $($script:gasRate.Gas) gas ($($script:gasRate.Source))"
Write-Host "  Gas fees:  deploy=${deployGasFee}ugnot, call=${callGasFee}ugnot (25% headroom included)"
if ($Network -eq "mainnet" -or $Network -eq "onyx") {
  Write-Host "  Policy:    mainnet and Onyx park new packages as inert until a pkg approver enables them." -ForegroundColor DarkYellow
}
Write-Host "  Stage dir: $stageRoot"
Write-Host ""
Write-Host "Staging packages with rewritten module paths..."

Stage-Package -Name "arcade" -SourceRelative "p/gizmo/arcade" -ModulePath $arcadePath
Stage-Package -Name "hub" -SourceRelative "r/gizmo/hub" -ModulePath $hubPath
Stage-Package -Name "cards" -SourceRelative "r/gizmo/cards" -ModulePath $cardsPath

Deploy-Package -Label "1/3 shared arcade package" -PkgPath $arcadePath -PkgDir (Join-Path $stageRoot "arcade")
Deploy-Package -Label "2/3 hub registry realm" -PkgPath $hubPath -PkgDir (Join-Path $stageRoot "hub")
Deploy-Package -Label "3/3 cards realm" -PkgPath $cardsPath -PkgDir (Join-Path $stageRoot "cards")

if (-not $SkipRegister) {
  Write-Host ""
  Write-Host "== Register cards with the hub ==" -ForegroundColor White
  $registerArgs = @(
    "-pkgpath", $hubPath,
    "-func", "RegisterGameSimple",
    "-args", $GameID,
    "-args", $GameSlug,
    "-args", $GameName,
    "-args", $GameTagline,
    "-args", $cardsPath,
    "-args", $GameCategory,
    "-args", "$MinWagerUgnot",
    "-args", "$MaxWagerUgnot",
    "-gas-fee", "${callGasFee}ugnot",
    "-gas-wanted", "$CallGasWanted",
    "-chainid", $ChainId,
    "-remote", $Remote,
    $Key
  )
  Invoke-GnokeyTx -Verb "call" -TxArgs $registerArgs
}

[int64]$fundUgnot = [int64][Math]::Round([decimal]$HouseFundGno * 1000000)
if (-not $SkipFundHouse -and $fundUgnot -gt 0) {
  Write-Host ""
  Write-Host "== Fund the cards house bankroll ==" -ForegroundColor White
  $fundArgs = @(
    "-pkgpath", $cardsPath,
    "-func", "FundHouse",
    "-send", "${fundUgnot}ugnot",
    "-gas-fee", "${callGasFee}ugnot",
    "-gas-wanted", "$CallGasWanted",
    "-chainid", $ChainId,
    "-remote", $Remote,
    $Key
  )
  Invoke-GnokeyTx -Verb "call" -TxArgs $fundArgs
  $requiredBankroll = [int64][Math]::Ceiling([double]$MaxWagerUgnot * 1.5)
  if ($fundUgnot -lt $requiredBankroll) {
    Write-Warning "House funding ($fundUgnot ugnot) is below 1.5x the $MaxWagerUgnot ugnot max wager ($requiredBankroll ugnot); large wagers will be rejected until the house is funded further."
  }
}

if (-not $DryRun) {
  Write-Host ""
  Write-Host "== Post-deploy checks ==" -ForegroundColor White
  foreach ($expression in @("$hubPath.GetGamesJSON()", "$cardsPath.GetHouseJSON()")) {
    Write-Host "> $Gnokey query vm/qeval -data `"$expression`" -remote $Remote" -ForegroundColor Cyan
    $checkRaw = & $Gnokey @script:gnokeyBaseArgs query vm/qeval -data $expression -remote $Remote 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0) { Write-Host $checkRaw.Trim() } else { Write-Warning "Post-deploy check failed for $expression" }
  }
}

Write-Host ""
Write-Host "Frontend environment (web/.env.local):" -ForegroundColor Green
if ($Network -eq "onyx") {
  Write-Host "NEXT_PUBLIC_DEFAULT_NETWORK=testnet"
  Write-Host "NEXT_PUBLIC_TESTNET_GNO_RPC_URL=$browserRpcUrl"
  Write-Host "NEXT_PUBLIC_TESTNET_ARCADE_PKG=$arcadePath"
  Write-Host "NEXT_PUBLIC_TESTNET_HUB_REALM=$hubPath"
  Write-Host "NEXT_PUBLIC_TESTNET_CARDS_REALM=$cardsPath"
  Write-Host "NEXT_PUBLIC_TESTNET_GNOBWEB_URL=$GnowebUrl"
  Write-Host "NEXT_PUBLIC_TESTNET_CHAIN_ID=$ChainId"
} else {
  Write-Host "NEXT_PUBLIC_DEFAULT_NETWORK=mainnet"
  Write-Host "NEXT_PUBLIC_GNO_RPC_URL=$browserRpcUrl"
  Write-Host "NEXT_PUBLIC_ARCADE_PKG=$arcadePath"
  Write-Host "NEXT_PUBLIC_HUB_REALM=$hubPath"
  Write-Host "NEXT_PUBLIC_CARDS_REALM=$cardsPath"
  Write-Host "NEXT_PUBLIC_GNOBWEB_URL=$GnowebUrl"
  Write-Host "NEXT_PUBLIC_CHAIN_ID=$ChainId"
}
Write-Host ""
if ($DryRun) {
  Write-Host "Dry run complete. Nothing was sent. Staged sources remain in $stageRoot" -ForegroundColor Yellow
} else {
  Write-Host "Deployment flow complete. Staged sources remain in $stageRoot" -ForegroundColor Green
}
