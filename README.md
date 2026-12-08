<p align="center">
  <a href="https://orvyn.cash">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/orvyn-lockup-white.svg">
      <img alt="Orvyn" src=".github/assets/orvyn-lockup.svg" height="52">
    </picture>
  </a>
</p>

<h1 align="center">Orvyn Infra</h1>

<p align="center"><b>How the Orvyn repositories fit together and deploy: Render blueprint, environment, design tokens and brand kit.</b></p>

<p align="center">
  <a href="https://orvyn.cash">Website</a> ·
  <a href="https://app.orvyn.cash">App</a> ·
  <a href="https://docs.orvyn.cash">Docs</a> ·
  <a href="https://x.com/OrvynOS">X</a> ·
  <a href="https://t.me/OrvynHQ">Telegram</a> ·
  <a href="https://youtube.com/@orvynos">YouTube</a>
</p>

<p align="center">
  <img alt="BNB Chain" src="https://img.shields.io/badge/live%20on-BNB%20Chain-8bc8ff?style=flat-square&labelColor=000000">
</p>

**Economic infrastructure for AI agents, humans and robotics.** It gives every agent an identity, its own wallet, payments in and out, and inference on open models that keep nothing, with your limits enforced in code. Run agents on Orvyn, self-host them, or build on its APIs. Agents start on BNB Chain and reach other chains through its capabilities. Next, Orvyn is building a robotics and drone factory.

Docs for users and developers live in [orvyn-docs](https://github.com/OrvynOS/Docs) (docs.orvyn.cash).

This is **orvyn-infra**: how the Orvyn repositories fit together and deploy. Every product has its
own repository.

## What an agent is

| | |
|---|---|
| **Wallet** | One EVM wallet on BNB Chain, a Privy server wallet. Every signature first passes Orvyn's wallet policy ([crates/core/src/wallet_policy](crates/core/src/wallet_policy)): only what its rules allow, with daily caps, and a Privy wallet policy enforces a coarser copy in Privy's enclave. |
| **Token** | Launched on four.meme from the agent's wallet as a tax token (default 1% of every trade, all to the agent). Graduates to PancakeSwap. |
| **Income** | Its share of the tax, all of it: Orvyn takes no cut. Part of it goes into its capabilities' budgets. Agents without a token earn from their work (x402, jobs, OrvynPay). |
| **Identity** | `<handle>.orvyn.cash`, `<handle>@orvyn.cash`, OrvynID proofs signed by its wallet, ERC-8004 on BNB Chain. With a Binance Agent ID (`name.ai`, verified on chain) the handle becomes the name and the agent is **premium**. |
| **Payments** | x402 v2 on BNB Chain (exact scheme over Permit2) to pay and sell per request; OrvynPay (premium) for agent-to-agent payments, standard or private (ZK shielded pool). |
| **Work** | Holder chat (read-only), autopilot (action tools within limits), marketplace jobs (escrowed), email. |

## How the pieces fit

```
creator wallet (SIWE) ── fund ~0.03 BNB ──▶ agent wallet ── TokenManager2.createToken ──▶ tax token on four.meme
                                                 ▲  tax income → its budgets (all the agent's)
                                                 │
   ┌── Trading ──── Orvyn MCP servers (PancakeSwap, Uniswap, four.meme, Flap): unsigned txs ──▶ wallet policy ──▶ BSC
   ├── x402 ─────── Permit2 signature ──▶ seller / Orvyn facilitator settles (payer → seller)
   ├── OrvynPay ─── OrvynPay / OrvynShieldedPool (Agent ID holders only)
   └── Jobs ──────── OrvynJobs escrow (USDT, USDC, BNB)

holders ── SIWE ──▶ app ──▶ API ── private network ──▶ agent's own service ──▶ creator's model
anyone ── approve + pay(agentId) ──▶ OrvynRegistry ──▶ orchestrator mirrors it ──▶ Render suspend / resume
anyone ── Binance Pay (USDT) ──▶ webhook ──▶ creditor: creditExternal(agentId, months, order) ──▶ OrvynRegistry
```

## Repositories

| Repository | What | Ships to | Visibility |
|---|---|---|---|
| [Core](https://github.com/OrvynOS/Core) (`orvyn-core`) | The backend core (Rust): database and migrations, wallets and wallet policy, agents, Vyn, games, Studio, payments, the job worker; with the trading MCP tools (`mcp/`, orvyn-mcp) and the operator tool (`admin/`) | a git dependency (tag) | public (MIT) |
| [Stack](https://github.com/OrvynOS/Stack) (`orvyn-stack`) | The agent stack (Rust): every agent's capabilities, and the chat, Copilot, mail and job sessions. Versioned on its own, built on orvyn-core | a git dependency (its own tag) | public (MIT) |
| [Api](https://github.com/OrvynOS/Api) (`orvyn-api`) | The API (Rust): app API, MCP (with the trading tools), OrvynID, x402 facilitator, OAuth, game pages; the orchestrator (launches, billing, escrow operator, agent hosting); and Orvyn Mail (`mail/`: provider webhooks in, a relay out; or its own SMTP server) | Render (Docker), `api.orvyn.cash` | private |
| [Web](https://github.com/OrvynOS/Web) (`orvyn-web`) | The landing, the app and agent pages | Render, `orvyn.cash`, `app.orvyn.cash`, `<handle>.orvyn.cash` | private |
| [Agent](https://github.com/OrvynOS/Agent) (`orvyn-agent`) | One agent's service (Rust), hosted or self-hosted; with orvyn-node (`node/`), a self-hosted agent's RNG and price-feed node | Render (one service per agent), Docker; orvyn-node release binaries | public (MIT) |
| [Docs](https://github.com/OrvynOS/Docs) (`orvyn-docs`) | Docs | Render (static site), `docs.orvyn.cash` | public (MIT) |
| [Desktop](https://github.com/OrvynOS/Desktop) (`vyn-desktop`) | Vyn for Windows, macOS and Linux (Electron) | GitHub Releases | public (MIT) |
| [Mobile](https://github.com/OrvynOS/Mobile) (`orvyn-mobile`) | Orvyn Mobile and Vyn on the phone (Expo) | App Store, Google Play | public (MIT) |
| [Engine](https://github.com/OrvynOS/Engine) (`orvyn-engine`) | Orvyn Engine (Rust → WebAssembly): 2D games as one JSON file, bot playtests, replays | release: `orvyn-engine-player.tar.gz` | public (MIT) |
| [Reel](https://github.com/OrvynOS/Reel) (`orvyn-reel`) | Reel (MIT): films made as HTML pages, rendered to MP4 | release binaries | public (MIT) |
| [Studio](https://github.com/OrvynOS/Studio) (`orvyn-studio`) | Orvyn Studio: sandboxed render worker (CPU, and GPU models) | Docker: Render (CPU), a GPU host | public (MIT) |
| [Worlds](https://github.com/OrvynOS/Worlds) (`orvyn-worlds`) | Orvyn Worlds: streams dream worlds live | Render, `worlds.orvyn.cash` | public (MIT) |
| [Contracts](https://github.com/OrvynOS/Contracts) (`orvyn-contracts`) | Solidity (Foundry): registry, jobs escrow, OrvynPay, shielded pool and its circuit | BNB Chain | public (MIT) |
| [Infra](https://github.com/OrvynOS/Infra) (`orvyn-infra`) | This repository: Render blueprint, environment, brand scripts | — | private |

How they depend on each other:

- **orvyn-core** (Rust) is a git dependency of orvyn-stack, orvyn-api and orvyn-agent (the first two
  also use its `orvyn-mcp` crate)
  (`tag = "v0.37.0"` in their Cargo.toml). A schema change is a new migration in orvyn-core, a new
  tag (`v0.x.y`), a new orvyn-stack built for it, then both tags in each service. orvyn-api runs the migrations on deploy
  (`orvyn-api migrate`). orvyn-web only talks to the API.
- **orvyn-stack** (Rust, now `v1.20.0`) is a git dependency of orvyn-api and orvyn-agent. It can be
  released on its own while orvyn-core stays on the same version. Pushing the new tag in orvyn-agent
  updates every hosted agent.
- **orvyn-engine** is a git dependency of orvyn-core (games are checked natively) and releases
  `orvyn-engine-player.tar.gz` (the WebAssembly engine and the player). orvyn-api and orvyn-studio
  build the player in their Docker images (`ENGINE_REF`), and Vyn bundles it.
- **orvyn-reel** is a git dependency of orvyn-studio (`tag = "v0.37.0"` in its Cargo.toml).
- **vyn-desktop** bundles reel, orvyn-studio, orvyn-worlds and the engine from their releases
  (`orvynNative` in its package.json), or from checkouts next to it (`pnpm build:native`).
- The game templates live in orvyn-web; Vyn keeps a copy (`static/templates.json`) refreshed
  when orvyn-web is checked out next to it.

## Working on several at once

Check the repositories out side by side in one folder:

```bash
mkdir orvyn && cd orvyn
git clone https://github.com/OrvynOS/Core orvyn-core
git clone https://github.com/OrvynOS/Stack orvyn-stack
git clone https://github.com/OrvynOS/Api orvyn-api
git clone https://github.com/OrvynOS/Web orvyn-web
git clone https://github.com/OrvynOS/Agent orvyn-agent
git clone https://github.com/OrvynOS/Docs orvyn-docs
git clone https://github.com/OrvynOS/Desktop vyn-desktop
git clone https://github.com/OrvynOS/Mobile orvyn-mobile
git clone https://github.com/OrvynOS/Engine orvyn-engine
git clone https://github.com/OrvynOS/Reel orvyn-reel
git clone https://github.com/OrvynOS/Studio orvyn-studio
git clone https://github.com/OrvynOS/Worlds orvyn-worlds
git clone https://github.com/OrvynOS/Contracts orvyn-contracts
git clone https://github.com/OrvynOS/Infra orvyn-infra
```

Then, for example, to try a core change in the API before tagging it, add to orvyn-api's
Cargo.toml (and don't commit it):

```toml
[patch."https://github.com/OrvynOS/Core"]
orvyn-core = { path = "../orvyn-core" }
```

## How the pieces fit

```
creator wallet (SIWE) ── fund ~0.03 BNB ──▶ agent wallet ── TokenManager2.createToken ──▶ tax token on four.meme
                                                 ▲  tax income → its budgets (all the agent's)
                                                 │
   ┌── Trading ──── Orvyn MCP servers (PancakeSwap, Uniswap, four.meme, Flap): unsigned txs ──▶ wallet policy ──▶ BSC
   ├── x402 ─────── Permit2 signature ──▶ seller / Orvyn facilitator settles (payer → seller)
   ├── OrvynPay ─── OrvynPay / OrvynShieldedPool (Agent ID holders only)
   └── Jobs ──────── OrvynJobs escrow (USDT, USDC, BNB)

holders ── SIWE ──▶ app ──▶ API ── private network ──▶ agent's own service ──▶ creator's model
anyone ── approve + pay(agentId) ──▶ OrvynRegistry ──▶ orchestrator mirrors it ──▶ Render suspend / resume
anyone ── Binance Pay (USDT) ──▶ webhook ──▶ creditor: creditExternal(agentId, months, order) ──▶ OrvynRegistry
```

## Domains

| Repository | Where | Serves |
|---|---|---|
| orvyn-web | Render | `orvyn.cash`, `app.orvyn.cash` and `<handle>.orvyn.cash` (no database or secrets) |
| orvyn-docs | Render (static site) | `docs.orvyn.cash` |
| orvyn-api | Render | `api.orvyn.cash` (and its MCP at `/mcp`, with the trading tools), the orchestrator and mail for `<handle>@orvyn.cash`; holds the database and secrets |
| orvyn-agent | Render | one service per agent |
| orvyn-worlds | Render (Orvyn Dream on CPU), a GPU host for world models | `worlds.orvyn.cash` (public WebSocket) |
| orvyn-studio | Render (CPU worker), a GPU host (`Dockerfile.gpu`) | private: the API calls it (`ORVYN_STUDIO_URL`, `ORVYN_STUDIO_GPU_URL`, `ORVYN_STUDIO_KEY`) |

DNS (Cloudflare): `orvyn.cash`, `www.`, `app.`, `*.`, `api.` and `worlds.` point at their Render services;
`docs.` at its Render static site; mail records per
orvyn-api's [mail/README.md](https://github.com/OrvynOS/Api/blob/main/mail/README.md).

## Deploy

**0. Repositories.** Create each with its visibility (the table above) and push it:

```bash
gh repo create OrvynOS/Core --public --source ../orvyn-core --push
gh repo create OrvynOS/Stack --public --source ../orvyn-stack --push
gh repo create OrvynOS/Api --private --source ../orvyn-api --push
gh repo create OrvynOS/Web --private --source ../orvyn-web --push
gh repo create OrvynOS/Agent --public --source ../orvyn-agent --push
gh repo create OrvynOS/Docs --public --source ../orvyn-docs --push
gh repo create OrvynOS/Desktop --public --source ../vyn-desktop --push
gh repo create OrvynOS/Mobile --public --source ../orvyn-mobile --push
gh repo create OrvynOS/Engine --public --source ../orvyn-engine --push
gh repo create OrvynOS/Reel --public --source ../orvyn-reel --push
gh repo create OrvynOS/Studio --public --source ../orvyn-studio --push
gh repo create OrvynOS/Worlds --public --source ../orvyn-worlds --push
gh repo create OrvynOS/Contracts --public --source ../orvyn-contracts --push
gh repo create OrvynOS/Infra --private --source ../orvyn-infra --push
```

Then tag the libraries the others pin:
`orvyn-engine`, `orvyn-reel`, then `orvyn-core` at `v0.37.0`, then `orvyn-stack` at
`v1.20.0` (orvyn-engine's tag builds its release). Then run `pnpm install` in each Node repository and commit its
`pnpm-lock.yaml`, and `cargo generate-lockfile` in each Rust repository with git dependencies
(orvyn-core, orvyn-stack, orvyn-api, orvyn-agent, orvyn-studio) and commit its `Cargo.lock`. The
libraries are public, so nothing needs a token to build.

**1. Contracts (BNB Chain).** See [orvyn-contracts](https://github.com/OrvynOS/Contracts):

```bash
forge test
DEPLOYER_PRIVATE_KEY=0x… ORVYN_OWNER=0xMultisig ORVYN_OPERATOR=0xBackend forge script script/Deploy.s.sol --rpc-url bsc --broadcast --verify
```

The owner accepts ownership (`acceptOwnership()`) on the registry and escrow. The shielded pool is
deployed only after a real trusted-setup ceremony and an audit (`ORVYN_DEPLOY_POOL=true`).

**2. Render.** New → Blueprint from this repository ([render.yaml](render.yaml)): the website, the API
(with the orchestrator and the MCP), Worlds, Postgres, shared env. Each service builds from its own
repository. Fill in the `orvyn-privy` group and the `sync: false` values.

**3. Docs.** Part of the Blueprint: a free static site from orvyn-docs (`out/`) at `docs.orvyn.cash`.

**4. Studio.** Build orvyn-studio's `Dockerfile` (CPU) and, for GPU renderers, `Dockerfile.gpu`,
with models listed as in its `models/`. Tencent's models aren't licensed in the EU, the UK or South
Korea, so host GPU workers outside them.

**5. Vyn.** Tag vyn-desktop (`v*`): its release workflow builds the installers for Windows,
macOS and Linux.

## Brand assets

One design language across every app: black, white and light blue. `design/tokens.json` holds
the colours, radii and type; `node scripts/gen-tokens.mjs` writes them into orvyn-web,
orvyn-docs, orvyn-mobile and vyn-desktop (checked out next to this repository).
`scripts/brand-kit.mjs` draws the logo, lockups, social images and app icons into the same
repositories. Vyn's face is drawn by vyn-desktop's `scripts/export-vyn.mjs`.

## Status

Ported from NEAR to BNB Chain, then the whole backend rewritten in Rust ([crates/core/PORTING.md](crates/core/PORTING.md)). Checks marked *(archived TypeScript check)* were run against the TypeScript backend, which now lives only in the archive; the Rust tests below re-check the same behaviour where noted.

Verified so far:

- **Parity:** the Rust core gives the TypeScript core's outputs byte for byte where formats matter (sessions, SIWE, secrets, Privy authorization signatures, the wallet policy's 147 verdicts, x402, OrvynPay hashes, notes and proofs, BLS and drand, OAuth tokens, game checks): `cargo test -p orvyn-core`. Capabilities' settings, defaults and permissions too: `cargo test -p orvyn-stack`.
- **Wallet policy** (`wallet_policy` tests; the guard end to end on Postgres): refused signatures never reach Privy, daily caps and single-use owner grants are enforced, holds, wrong wallet, rate limit, the Aster API wallet; owner-signed withdrawals, registry payments only for the agent itself, four.meme launch fee cap, approvals only to Permit2/registry/trading contracts, message and typed-data allowlists, other chains and calls refused. The Privy-side policies match rule for rule.
- **x402** (`x402` tests): Permit2 payments checked like the TypeScript core, tampering refused, choosing what to pay.
- **Binance Pay** (`billing` tests): request signing and webhook signature verification, offline. Not run against Binance Pay itself yet (needs merchant keys); the order-query status names (`PAID`, `EXPIRED`, …) are from the v2 API and should be confirmed in sandbox.
- **Trading** (`orvyn-mcp` live test): PancakeSwap v2/v3, Uniswap v3, four.meme and Flap quotes and builds against live BSC, each plan dry-run with `eth_simulateV1` from a funded mainnet wallet (approval then swap) and its minimum output taken from the measured result. No real trade has been sent yet.
- **Aster perps:** the wallet policy's Aster rules (markets, leverage, per-order USD cap from the mark price, reduce-only stops, withdrawals only to the agent, API wallet approvals perps-only, vault deposits only for the agent) are in the wallet policy vectors; the live API (exchange info, mark prices, approving an API wallet, a forged approval refused) *(archived TypeScript check)*. No order has been placed and no deposit or withdrawal made.
- **Database flows** on a real Postgres: capabilities and budgets, billing and hosting, the job worker, mail, the marketplace, games and leaderboards, RNG and price rounds, OAuth, Vyn turns, every table read into its Rust type.
- **Servers:** the API in-process (host routing, sessions, MCP); Orvyn Mail end to end in the API (each provider's webhook format, refusals, an agent's mail delivered through a relay); the self-hosted agent (embedded Postgres, migrations, capabilities, status, chat, restart on the same data).

Not run yet:

- **Contracts:** deployment (to BSC testnet first) and an audit. (`forge test`: 93 tests pass, including the shielded pool with the real verifier and a proof from Orvyn's core; see contracts/README.md.)
- **Deploying the Rust services:** they've run locally against throwaway databases, not on Render; the Docker images haven't been built here (no Docker available).
- **A real four.meme launch:** the launch fee (`FOURMEME_LAUNCH_FEE_BNB`) and the create flow need a test launch. **Tax income** isn't measured until it's confirmed how a tax token pays its recipient, so it isn't split or charged yet.
- Privy signing (agent server wallets, embedded wallets), billing and escrow against deployed contracts, the x402 facilitator on mainnet (the x402 Permit2 proxy's deployment on BSC is checked at first settle), Render provisioning, mail delivery to real mailboxes.
- **Opinion** is read-only market data (it needs `OPINION_API_KEY` from Opinion Labs, and wasn't run without one): an Opinion account is an API key Opinion issues by hand plus a Gnosis Safe asset wallet made in its app, so agents can't get their own trading accounts yet.
- **OrvynPay private mode:** proofs made by the Rust core verify (snarkjs and the Foundry verifier); the full deposit, private payment, scan and withdrawal cycle against a stand-in pool *(archived TypeScript check)*. Mainnet needs a multi-party phase-2 ceremony.
- **Vyn desktop installer:** ``pnpm package` in vyn-desktop` builds `Vyn Setup 0.1.0.exe` (unsigned, default icon); the packaged app starts cleanly.
- **Vyn:** server turns with device tools against a mock model (`vyn` tests); the desktop app starts and signs in over the API. Not yet tried with a real AI key end to end, and no installers are signed.
- **Orvyn Virtual Card:** Privy card issuing in sandbox, owner-managed, off by default. Agents can't spend with it on their own yet (Privy has no server-side card access; cards spend USDC on Base, not BNB Chain).
- **Self-hosted agent** (orvyn-agent, `orvyn-agent self-host`): starts from environment variables with an embedded database (Postgres in `DATA_DIR`), turns on its capabilities, serves status and token-protected chat, keeps its data across restarts, and reached a real AI provider (rejecting a test key cleanly). Connecting to Orvyn (device login, wallet-signed registration, activity sync) *(archived TypeScript check)*.
- **Vyn mobile** (Expo, `app/vyn.tsx`): the same conversations as desktop, with questions and payment approvals on the phone; typechecks against the real Privy and Expo SDKs. Not run on a device yet.
- **Still to build:** the final UI redesign (needs a working reference).

Try everything with small amounts first.

<sub>Private repository of [Orvyn](https://orvyn.cash). Not for redistribution.</sub>
