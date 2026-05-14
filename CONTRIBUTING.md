# Contributing to SoroVault 🤝

Thank you for your interest in contributing to **SoroVault**! This document explains our development workflow, issue conventions, and the specifics of the **Drips Stellar Wave** contributor program.

**Repository:** [https://github.com/zakayola/sorovault](https://github.com/zakayola/sorovault)  
**Maintainer:** [@AlAfiz](https://github.com/AlAfiz)

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Drips Wave Workflow](#drips-wave-workflow)
- [Issue Taxonomy & Complexity Labels](#issue-taxonomy--complexity-labels)
- [Development Setup](#development-setup)
- [Pull Request Process](#pull-request-process)
- [Commit Convention](#commit-convention)
- [Package-Specific Guidelines](#package-specific-guidelines)

---

## Code of Conduct

All participants are expected to uphold respectful, professional discourse. Harassment, gatekeeping, or dismissive behavior toward new contributors will result in immediate removal.

---

## Drips Wave Workflow

SoroVault is an active participant in the **[Drips Network](https://drips.network) Stellar Wave** — a funding program that routes open-source capital directly to contributors who resolve issues on participating repositories.

### Step-by-Step Contribution Flow

```
1. Browse issues  →  2. Claim  →  3. Fork & branch  →  4. PR  →  5. Review  →  6. Merge & earn
```

**1. Find a scoped issue**  
All contributor-ready issues are tagged with the `Stellar Wave` label. Browse them at:  
[https://github.com/zakayola/sorovault/issues?q=label%3A%22Stellar+Wave%22](https://github.com/zakayola/sorovault/issues?q=label%3A%22Stellar+Wave%22)

**2. Claim the issue**  
Comment `I'm working on this` on the issue. The maintainer will assign it to you within **24 hours**. Do not open a PR for an unassigned issue — it may conflict with another contributor's in-progress work.

**3. Fork & create a feature branch**  
```bash
git checkout -b feat/issue-42-vesting-logic
```
Branch naming convention: `feat/<issue-number>-<short-description>`

**4. Open a Draft PR early**  
Open a Draft PR as soon as you have initial work. This signals progress and prevents duplicate effort. Reference the issue number:
```
Closes #42
```

**5. Request review**  
Mark your PR as "Ready for Review." The maintainer commits to a **48-hour review SLA** on all open, assignee-held PRs. This fast turnaround is intentional — it maximizes the two-way Drips rating score for both the maintainer and the contributor, benefiting everyone in the program.

**6. Merge & allocation**  
Once merged, your Drips allocation is recorded on-chain against the resolved issue. No manual steps required on your end.

---

## Issue Taxonomy & Complexity Labels

Every `Stellar Wave` issue is additionally tagged with a complexity label. These map to Drips Point weights used to determine allocation size.

### Label System

| Label | Drips Points | Expected Scope | Examples |
|---|---|---|---|
| `complexity: trivial` | **100 Points** | < 4 hours · self-contained | Add an enum variant, write a unit test, fix a typo in docs, add input validation to a form field |
| `complexity: medium` | **150 Points** | 4–12 hours · single package | Implement vesting schedule logic, add a REST API route with pagination, build a React component with state |
| `complexity: high` | **200 Points** | 12+ hours · cross-package | Add MultiApproval vault type end-to-end, integrate an oracle price-feed trigger, implement contract upgrade pattern |

Additional issue labels:

| Label | Meaning |
|---|---|
| `good first issue` | No prior Soroban knowledge required; pairing session available |
| `contracts` | Work is scoped to `packages/contracts` (Rust/Soroban) |
| `backend` | Work is scoped to `packages/backend` (Fastify/TypeScript) |
| `frontend` | Work is scoped to `packages/frontend` (Next.js) |
| `docs` | Documentation improvements |
| `bug` | Confirmed defect with reproduction steps |

---

## Development Setup

### Full Monorepo (Recommended)

```bash
git clone https://github.com/zakayola/sorovault.git
cd sorovault
npm install
npm run dev       # starts all packages in parallel
```

### Working on a Single Package

You can run only the package relevant to your issue:

```bash
# Backend only
cd packages/backend && npm run dev

# Frontend only
cd packages/frontend && npm run dev

# Contracts only (Rust)
cd packages/contracts && cargo test
```

### Environment Variables

Copy the example env file before running:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `STELLAR_NETWORK` | `testnet` or `mainnet` | `testnet` |
| `SOROVAULT_CONTRACT_ID` | Deployed contract address | *(set after deploy)* |
| `RPC_URL` | Stellar RPC endpoint | `https://soroban-testnet.stellar.org` |
| `PORT` | Backend API port | `4000` |

---

## Pull Request Process

### PR Checklist

Before marking your PR as "Ready for Review", confirm:

- [ ] The PR references the issue it closes (`Closes #XX`)
- [ ] All existing tests pass (`npm run test` in the affected package)
- [ ] New logic has corresponding unit tests
- [ ] TypeScript compiles without errors (`npm run build`)
- [ ] Linter passes (`npm run lint`)
- [ ] The PR description explains **what** changed and **why**

### PR Size Guidelines

Keep PRs focused. A PR for a `complexity: trivial` issue should not exceed ~200 lines of diff. If your changes are growing, consider splitting into multiple sequential issues.

---

## Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(contracts): add vesting schedule state machine
fix(backend): correct pagination offset calculation
docs(readme): update quickstart commands
test(frontend): add VaultCard render tests
chore: upgrade @stellar/stellar-sdk to 12.x
```

Types: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`, `perf`, `ci`

---

## Package-Specific Guidelines

### `packages/contracts` (Rust / Soroban)

- Follow the Soroban SDK naming conventions (`snake_case` for functions, `SCREAMING_SNAKE_CASE` for storage keys).
- All public contract functions must have a matching `#[cfg(test)]` unit test.
- Do not add `std` dependencies — Soroban contracts run in a `no_std` WASM environment.
- Run `cargo clippy` before submitting — the CI will reject clippy warnings.

### `packages/backend` (Fastify / TypeScript)

- All new routes must be added in `src/routes/` as separate route files and registered in `src/index.ts`.
- Use the JSON mock DB (`src/db/vaults.json`) for local development. Do not add a real database dependency without opening a discussion issue first.
- Validate all request bodies using Fastify's built-in JSON schema validation.
- Return consistent error shapes: `{ error: string, statusCode: number }`.

### `packages/frontend` (Next.js 14)

- Use the App Router (`src/app/`) exclusively — no Pages Router patterns.
- All wallet interactions must go through `src/lib/freighter.ts`.
- Components go in `src/components/`. Keep components pure where possible; lift state up to page level.
- Use Tailwind utility classes — avoid inline `style` props.
- All interactive elements must have `id` attributes for testability.

---

## Questions?

Open a [Discussion](https://github.com/zakayola/sorovault/discussions) or tag `@AlAfiz` in your issue comment. Response time is typically under 24 hours.

Happy building! 🚀
