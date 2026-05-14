/**
 * SoroVault — Main Dashboard Page
 *
 * Route: /
 *
 * Displays:
 *  - Protocol stats (total vaults, total locked, active vaults)
 *  - Vault grid filtered by status tabs
 *  - Wallet connect / disconnect
 *  - Create Vault modal trigger
 *
 * Contributor opportunities:
 *  - (trivial)  Add a "Copy address" button next to the connected wallet address
 *  - (medium)   Filter vaults by connected wallet address when "My Vaults" tab is active
 *  - (medium)   Add skeleton loading states while vaults are fetching
 *  - (high)     Add real-time vault status sync via Soroban RPC event subscription
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { VaultCard } from "@/components/VaultCard";
import { CreateVaultModal } from "@/components/CreateVaultModal";
import { connectWallet, shortenAddress, type WalletState } from "@/lib/freighter";
import type { Vault, VaultStatus } from "@/lib/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

const FILTER_TABS: { label: string; value: VaultStatus | "All" }[] = [
  { label: "All",       value: "All" },
  { label: "Active",    value: "Active" },
  { label: "Unlocked",  value: "Unlocked" },
  { label: "Claimed",   value: "Claimed" },
  { label: "Cancelled", value: "Cancelled" },
];

// ── Demo data (used when API is unreachable) ──────────────────────────────────

const DEMO_VAULTS: Vault[] = [
  {
    id: 0,
    creator:    "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    beneficiary:"GBDXSAOVKZKVKZ3AJHUWOVQT7J3FXJBFB3J5FDOQ3MGKRVG3DFAXSV",
    asset:      "native",
    amount:     "5000000000",
    kind:       "TimeLock",
    status:     "Active",
    unlock_ledger: 800000,
    approvals_required: 0,
    approvals_received: 0,
    approvers:  [],
    oracle:     "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    created_at: 750000,
    indexed_at: "2024-12-01T10:00:00.000Z",
  },
  {
    id: 1,
    creator:    "GBDXSAOVKZKVKZ3AJHUWOVQT7J3FXJBFB3J5FDOQ3MGKRVG3DFAXSV",
    beneficiary:"GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    asset:      "native",
    amount:     "10000000000",
    kind:       "Milestone",
    status:     "Unlocked",
    unlock_ledger: 0,
    approvals_required: 0,
    approvals_received: 0,
    approvers:  [],
    oracle:     "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    created_at: 760000,
    indexed_at: "2024-12-02T14:30:00.000Z",
  },
  {
    id: 2,
    creator:    "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    beneficiary:"GBDXSAOVKZKVKZ3AJHUWOVQT7J3FXJBFB3J5FDOQ3MGKRVG3DFAXSV",
    asset:      "native",
    amount:     "25000000000",
    kind:       "MultiApproval",
    status:     "Active",
    unlock_ledger: 0,
    approvals_required: 3,
    approvals_received: 1,
    approvers:  [
      "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
      "GBDXSAOVKZKVKZ3AJHUWOVQT7J3FXJBFB3J5FDOQ3MGKRVG3DFAXSV",
      "GDRXE2BQUC3AZNPVFSCEZ76NJ3WWL25FYFK6RGZGIEKWE4SOOHSUJUJ",
    ],
    oracle:     "GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKD4ELZQRKEMZFRZWNBE",
    created_at: 770000,
    indexed_at: "2024-12-03T09:00:00.000Z",
  },
  {
    id: 3,
    creator:    "GDRXE2BQUC3AZNPVFSCEZ76NJ3WWL25FYFK6RGZGIEKWE4SOOHSUJUJ",
    beneficiary:"GBDXSAOVKZKVKZ3AJHUWOVQT7J3FXJBFB3J5FDOQ3MGKRVG3DFAXSV",
    asset:      "native",
    amount:     "7500000000",
    kind:       "Vesting",
    status:     "Active",
    unlock_ledger: 780000,
    approvals_required: 0,
    approvals_received: 0,
    approvers:  [],
    oracle:     "GDRXE2BQUC3AZNPVFSCEZ76NJ3WWL25FYFK6RGZGIEKWE4SOOHSUJUJ",
    created_at: 775000,
    indexed_at: "2024-12-04T16:00:00.000Z",
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [vaults, setVaults]             = useState<Vault[]>([]);
  const [filter, setFilter]             = useState<VaultStatus | "All">("All");
  const [isLoading, setIsLoading]       = useState(true);
  const [isDemo, setIsDemo]             = useState(false);
  const [wallet, setWallet]             = useState<WalletState>({
    isConnected: false, publicKey: null, network: null, error: null,
  });
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [walletLoading, setWalletLoading] = useState(false);

  // ── Fetch vaults ────────────────────────────────────────────────────────────

  const fetchVaults = useCallback(async () => {
    setIsLoading(true);
    try {
      const url = filter === "All" ? `${API_BASE}/vaults` : `${API_BASE}/vaults?status=${filter}`;
      const res  = await fetch(url, { next: { revalidate: 0 } } as RequestInit);
      if (!res.ok) throw new Error("API error");
      const json = await res.json() as { data: Vault[]; count: number };
      setVaults(json.data);
      setIsDemo(false);
    } catch {
      // Fall back to demo data when API is not running
      const filtered = filter === "All" ? DEMO_VAULTS : DEMO_VAULTS.filter((v) => v.status === filter);
      setVaults(filtered);
      setIsDemo(true);
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => { void fetchVaults(); }, [fetchVaults]);

  // ── Wallet ──────────────────────────────────────────────────────────────────

  async function handleConnectWallet() {
    setWalletLoading(true);
    const state = await connectWallet();
    setWallet(state);
    setWalletLoading(false);
  }

  // ── Stats ──────────────────────────────────────────────────────────────────

  const allVaults = isDemo ? DEMO_VAULTS : vaults;
  const totalLocked = allVaults.reduce(
    (sum, v) => (v.status === "Active" || v.status === "Unlocked" ? sum + Number(v.amount) : sum),
    0
  );
  const activeCount  = allVaults.filter((v) => v.status === "Active").length;
  const unlockedCount= allVaults.filter((v) => v.status === "Unlocked").length;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen">
      {/* ── Navigation ── */}
      <nav className="sticky top-0 z-30 border-b border-surface-border bg-surface/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-vault-600 flex items-center justify-center text-base font-bold">
              🔐
            </div>
            <div>
              <span className="text-white font-bold text-lg tracking-tight">SoroVault</span>
              <span className="ml-2 text-[10px] font-semibold bg-vault-500/20 text-vault-300 px-2 py-0.5 rounded-full">
                TESTNET
              </span>
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {isDemo && (
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-amber-400 bg-amber-400/10 px-3 py-1.5 rounded-full border border-amber-400/20">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Demo mode — start backend for live data
              </span>
            )}

            {wallet.isConnected ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 bg-surface-card border border-surface-border rounded-xl px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="address-mono text-xs text-gray-300">
                    {shortenAddress(wallet.publicKey ?? "", 5)}
                  </span>
                </div>
                <button
                  id="create-vault-btn"
                  onClick={() => setIsModalOpen(true)}
                  className="btn-primary text-sm"
                >
                  + New Vault
                </button>
              </div>
            ) : (
              <button
                id="connect-wallet-btn"
                onClick={handleConnectWallet}
                disabled={walletLoading}
                className="btn-primary text-sm"
              >
                {walletLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Connecting…
                  </span>
                ) : (
                  "Connect Freighter"
                )}
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* ── Hero header ── */}
        <header className="mb-10 animate-slide-up">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Asset Vault{" "}
            <span className="bg-gradient-to-r from-vault-400 to-vault-200 bg-clip-text text-transparent">
              Protocol
            </span>
          </h1>
          <p className="mt-3 text-gray-400 max-w-xl text-lg">
            Lock Stellar assets under programmable conditions — time locks, vesting schedules,
            milestone gates, and multi-party approvals.
          </p>
        </header>

        {/* ── Stats row ── */}
        <section
          aria-label="Protocol statistics"
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10 animate-fade-in"
        >
          <StatCard
            label="Total Vaults"
            value={String(allVaults.length)}
            sub="all time"
            icon="🔐"
          />
          <StatCard
            label="Total Locked"
            value={`${(totalLocked / 1e7).toLocaleString(undefined, { maximumFractionDigits: 0 })} XLM`}
            sub="in active vaults"
            icon="💎"
            accent
          />
          <StatCard
            label="Active"
            value={String(activeCount)}
            sub="vaults locked"
            icon="🟢"
          />
          <StatCard
            label="Ready to Claim"
            value={String(unlockedCount)}
            sub="vaults unlocked"
            icon="🔓"
          />
        </section>

        {/* ── Filter tabs ── */}
        <div
          role="tablist"
          aria-label="Filter vaults by status"
          className="flex gap-1.5 mb-6 bg-surface-card border border-surface-border rounded-xl p-1 w-fit"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              id={`filter-tab-${tab.value.toLowerCase()}`}
              role="tab"
              aria-selected={filter === tab.value}
              onClick={() => setFilter(tab.value as VaultStatus | "All")}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200
                ${filter === tab.value
                  ? "bg-vault-600 text-white shadow-sm"
                  : "text-gray-400 hover:text-white hover:bg-surface-hover"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Vault grid ── */}
        <section aria-label="Vault list">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card h-64 animate-pulse bg-surface-hover" />
              ))}
            </div>
          ) : vaults.length === 0 ? (
            <EmptyState filter={filter} onCreateVault={() => setIsModalOpen(true)} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {vaults.map((vault) => (
                <VaultCard
                  key={vault.id}
                  vault={vault}
                  onAction={() => alert(`Vault #${vault.id} details — coming soon!`)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── Wallet error ── */}
        {wallet.error && (
          <div
            role="alert"
            className="mt-6 bg-red-500/10 border border-red-500/30 rounded-xl px-5 py-4 text-sm text-red-400"
          >
            ⚠ {wallet.error}
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-surface-border mt-20 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
          <p>© 2024 SoroVault · Built by <a href="https://github.com/AlAfiz" className="text-vault-400 hover:text-vault-300">@AlAfiz</a> · <a href="https://github.com/zakayola/sorovault" className="text-vault-400 hover:text-vault-300">zakayola</a></p>
          <p>Participating in <span className="text-vault-400 font-semibold">Drips Stellar Wave</span></p>
        </div>
      </footer>

      {/* ── Modal ── */}
      <CreateVaultModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        publicKey={wallet.publicKey}
      />
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, icon, accent,
}: {
  label: string; value: string; sub: string; icon: string; accent?: boolean;
}) {
  return (
    <div className={`stat-card ${accent ? "border-vault-800/60 bg-vault-950/30" : ""}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xl">{icon}</span>
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <p className={`text-2xl font-bold tracking-tight ${accent ? "text-vault-300" : "text-white"}`}>
        {value}
      </p>
      <p className="text-xs text-gray-600">{sub}</p>
    </div>
  );
}

function EmptyState({
  filter,
  onCreateVault,
}: {
  filter: string;
  onCreateVault: () => void;
}) {
  return (
    <div className="text-center py-20 card border-dashed animate-fade-in">
      <div className="text-5xl mb-4">🔍</div>
      <h3 className="text-lg font-semibold text-white mb-1">
        No {filter !== "All" ? filter.toLowerCase() : ""} vaults found
      </h3>
      <p className="text-gray-500 text-sm mb-6">
        {filter === "All"
          ? "Be the first to create a vault on SoroVault."
          : `There are no vaults with status "${filter}" yet.`}
      </p>
      <button
        id="empty-state-create-btn"
        onClick={onCreateVault}
        className="btn-primary"
      >
        + Create a Vault
      </button>
    </div>
  );
}
