/**
 * SoroVault — VaultCard Component
 *
 * Displays a single vault's key information in a compact card.
 *
 * Contributor opportunity (complexity: trivial):
 *   - Add a "Copy vault ID" button with a clipboard icon.
 * Contributor opportunity (complexity: medium):
 *   - Add an animated countdown timer for TimeLock vaults showing ledgers remaining.
 */

"use client";

import type { Vault } from "@/lib/types";
import { shortenAddress } from "@/lib/freighter";

// ── Status badge config ───────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  Vault["status"],
  { label: string; dot: string; badge: string }
> = {
  Active:    { label: "Active",    dot: "bg-emerald-400",  badge: "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30" },
  Unlocked:  { label: "Unlocked",  dot: "bg-amber-400",    badge: "bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30" },
  Claimed:   { label: "Claimed",   dot: "bg-vault-400",    badge: "bg-vault-500/10 text-vault-300 ring-1 ring-vault-500/30" },
  Cancelled: { label: "Cancelled", dot: "bg-gray-500",     badge: "bg-gray-700/50 text-gray-400 ring-1 ring-gray-600/30" },
};

const KIND_CONFIG: Record<
  Vault["kind"],
  { label: string; icon: string; color: string }
> = {
  TimeLock:     { label: "Time Lock",      icon: "⏱",  color: "text-sky-400" },
  Vesting:      { label: "Vesting",        icon: "📈",  color: "text-purple-400" },
  Milestone:    { label: "Milestone",      icon: "🎯",  color: "text-amber-400" },
  MultiApproval:{ label: "Multi-Approval", icon: "🔐",  color: "text-rose-400" },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatAmount(stroops: string): string {
  const xlm = Number(stroops) / 1e7;
  return xlm.toLocaleString(undefined, { maximumFractionDigits: 2 }) + " XLM";
}

// ── Component ────────────────────────────────────────────────────────────────

interface VaultCardProps {
  vault: Vault;
  onAction?: (vault: Vault) => void;
}

export function VaultCard({ vault, onAction }: VaultCardProps) {
  const status = STATUS_CONFIG[vault.status];
  const kind   = KIND_CONFIG[vault.kind];

  return (
    <article
      id={`vault-card-${vault.id}`}
      className="card card-hover p-5 flex flex-col gap-4 animate-fade-in"
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-vault-950 border border-vault-800/50 flex items-center justify-center text-xl">
            {kind.icon}
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">
              Vault <span className="font-mono text-vault-400">#{vault.id}</span>
            </p>
            <p className={`text-xs font-medium ${kind.color}`}>{kind.label}</p>
          </div>
        </div>

        {/* Status badge */}
        <span className={`badge ${status.badge} shrink-0`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot} animate-pulse-slow`} />
          {status.label}
        </span>
      </div>

      {/* ── Amount ── */}
      <div className="bg-surface-hover rounded-xl px-4 py-3 text-center">
        <p className="text-2xl font-bold text-white tracking-tight">
          {formatAmount(vault.amount)}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">Total locked</p>
      </div>

      {/* ── Parties ── */}
      <div className="space-y-2">
        <PartyRow label="Creator"     address={vault.creator} />
        <PartyRow label="Beneficiary" address={vault.beneficiary} />
        {vault.kind === "Milestone" && (
          <PartyRow label="Oracle" address={vault.oracle} />
        )}
      </div>

      {/* ── Meta ── */}
      {vault.kind === "TimeLock" && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Unlock ledger</span>
          <span className="font-mono text-gray-300">{vault.unlock_ledger.toLocaleString()}</span>
        </div>
      )}
      {vault.kind === "MultiApproval" && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Approvals</span>
          <span className="font-mono text-gray-300">
            {vault.approvals_received} / {vault.approvals_required}
          </span>
        </div>
      )}

      {/* ── Action ── */}
      {onAction && (vault.status === "Active" || vault.status === "Unlocked") && (
        <button
          id={`vault-action-${vault.id}`}
          onClick={() => onAction(vault)}
          className="btn-primary w-full text-sm mt-1"
        >
          {vault.status === "Unlocked" ? "Claim Funds →" : "View Details →"}
        </button>
      )}
    </article>
  );
}

function PartyRow({ label, address }: { label: string; address: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-gray-500 shrink-0 w-20">{label}</span>
      <span className="address-mono truncate">{shortenAddress(address)}</span>
    </div>
  );
}
