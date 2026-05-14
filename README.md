# SoroVault 🔐

> **A Decentralized Asset Vault & Conditional Release Protocol on Stellar/Soroban**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Built on Stellar](https://img.shields.io/badge/Built%20on-Stellar-7B2D8B)](https://stellar.org)
[![Soroban](https://img.shields.io/badge/Smart%20Contracts-Soroban-blueviolet)](https://soroban.stellar.org)
[![Turborepo](https://img.shields.io/badge/Monorepo-Turborepo-EF4444)](https://turbo.build)
[![Wave: Stellar](https://img.shields.io/badge/Drips%20Wave-Stellar-00AAFF)](https://drips.network)

**Repository:** [https://github.com/zakayola/sorovault](https://github.com/zakayola/sorovault)  
**Maintainer:** [@AlAfiz](https://github.com/AlAfiz) · **Organization:** [@zakayola](https://github.com/zakayola)

---

## What is SoroVault?

SoroVault is an open-source, infrastructure-level **programmable asset vault protocol** built on Stellar's Soroban smart contract platform. It allows anyone to lock Stellar-native assets (XLM, SACs, or custom Soroban tokens) under programmable conditions — time locks, vesting schedules, milestone gates, or multi-party approvals — without trusting a centralized custodian.

Think of SoroVault as the **"conditional escrow primitive"** for the Stellar ecosystem. Every DeFi application that needs locked liquidity, vesting allocations, or trustless milestone payments can compose on top of it.

### The Four Vault Types

| Vault Type | Description | Use Case |
|---|---|---|
| **TimeLock** | Assets unlock at a specific ledger sequence or UNIX timestamp | Grant vesting, lockup periods |
| **Vesting** | Linear or cliff-based drip release over a schedule | Team token vesting, payroll |
| **Milestone** | Unlocked by an authorized oracle or multisig approval | Contractor payments, bounties |
| **MultiApproval** | Requires M-of-N signers to trigger release | DAO treasury releases |

---

## Project Architecture (Turborepo Monorepo)

```
sorovault/
├── packages/
│   ├── contracts/          # Rust / Soroban — on-chain vault logic
│   ├── backend/            # Node.js / Fastify / TypeScript — indexer & REST API
│   └── frontend/           # Next.js 14 / Tailwind / TypeScript — vault dashboard
├── package.json            # Workspace root
├── turbo.json              # Pipeline configuration
├── README.md
└── CONTRIBUTING.md
```

---

## Quick Start (Turborepo)

### Prerequisites

- **Node.js** ≥ 20.0.0 & **npm** ≥ 10
- **Rust** (stable toolchain) + `wasm32-unknown-unknown` target
- **Stellar CLI** (`cargo install --locked stellar-cli`)

### 1. Clone & Install

```bash
git clone https://github.com/zakayola/sorovault.git
cd sorovault
npm install
```

### 2. Run All Services in Dev Mode

```bash
npm run dev
```

This starts all packages in parallel via Turborepo:
- **Frontend** → [http://localhost:3000](http://localhost:3000)
- **Backend API** → [http://localhost:4000](http://localhost:4000)

### 3. Build Everything

```bash
npm run build
```

### 4. Run Linter Across All Packages

```bash
npm run lint
```

### 5. Build & Deploy the Smart Contract (Testnet)

```bash
cd packages/contracts
chmod +x deploy.sh
./deploy.sh
```

---

## Package-Specific Setup

### `packages/contracts` (Soroban)

```bash
cd packages/contracts
cargo build --target wasm32-unknown-unknown --release
cargo test
```

### `packages/backend` (Fastify API)

```bash
cd packages/backend
npm run dev        # hot-reload via ts-node
npm run build      # compile TypeScript
npm start          # run compiled output
```

The backend uses a **local JSON file as a mock database** (`src/db/vaults.json`) — no external database required for local development.

### `packages/frontend` (Next.js 14)

```bash
cd packages/frontend
npm run dev        # starts on port 3000
npm run build
npm start
```

Requires [Freighter Wallet](https://www.freighter.app/) browser extension for wallet integration.

---

## Wave Contributors 🌊

SoroVault participates in the **[Drips Network](https://drips.network) Stellar Wave** funding program. As the project maintainer, I am actively routing funds to open-source contributors who resolve issues.

### How the Contributor Program Works

1. **Find an issue** tagged with the `Stellar Wave` label on the [Issues tab](https://github.com/zakayola/sorovault/issues).
2. **Comment on the issue** to express interest — I review and assign within 24 hours.
3. **Open a Pull Request** referencing the issue number (`Closes #XX`).
4. **Receive a fast review** — I prioritize 48-hour PR turnarounds to maximize the two-way rating score for both maintainer and contributor on Drips.
5. **Earn your allocation** — your Drips contribution is logged on-chain once the PR is merged.

### Issue Complexity & Point Weights

| Label | Complexity | Drips Points |
|---|---|---|
| `complexity: trivial` | Self-contained, <4 hours of work | **100 Points** |
| `complexity: medium` | Feature-level, requires design discussion | **150 Points** |
| `complexity: high` | Architectural, spans multiple packages | **200 Points** |

### Why Contribute to SoroVault?

- ✅ **Fast PR reviews** — 48-hour SLA on all open PRs
- ✅ **Clear issue scoping** — every issue has Acceptance Criteria and a Definition of Done
- ✅ **Stellar ecosystem** — build your on-chain reputation in a growing ecosystem
- ✅ **Modular codebase** — you can contribute to contracts, API, or frontend independently
- ✅ **Mentorship** — new to Soroban? Issues marked `good first issue` include pairing sessions

---

## Roadmap

- [x] Phase 1: Monorepo scaffold & TimeLock vault contract
- [ ] Phase 2: Vesting schedule logic & full backend REST API
- [ ] Phase 3: Frontend vault dashboard with Freighter integration
- [ ] Phase 4: Milestone vault with oracle/multisig gate
- [ ] Phase 5: MultiApproval vault & on-chain governance hooks
- [ ] Phase 6: Mainnet deployment & audit

---

## License

MIT © [AlAfiz](https://github.com/AlAfiz) / [zakayola](https://github.com/zakayola)
