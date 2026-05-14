/**
 * SoroVault — CreateVaultModal Component
 *
 * Slide-in modal for creating new vaults.
 * Currently scaffolds the TimeLock vault form.
 *
 * Contributor opportunity (complexity: medium):
 *   - Add a vault-kind selector (tabs) to switch between TimeLock / Vesting /
 *     Milestone / MultiApproval and render the appropriate form fields.
 * Contributor opportunity (complexity: trivial):
 *   - Add min/max validation to the unlock_ledger input based on current ledger.
 */

"use client";

import { useState } from "react";
import type { VaultKind } from "@/lib/types";

interface CreateVaultForm {
  kind: VaultKind;
  beneficiary: string;
  asset: string;
  amount: string;
  unlock_ledger: string;
  oracle: string;
  approvers: string;
  approvals_required: string;
}

const DEFAULT_FORM: CreateVaultForm = {
  kind: "TimeLock",
  beneficiary: "",
  asset: "native",
  amount: "",
  unlock_ledger: "",
  oracle: "",
  approvers: "",
  approvals_required: "2",
};

const VAULT_KINDS: { value: VaultKind; label: string; icon: string; description: string }[] = [
  { value: "TimeLock",      icon: "⏱",  label: "Time Lock",       description: "Unlocks after a set ledger" },
  { value: "Vesting",       icon: "📈", label: "Vesting",          description: "Linear drip release" },
  { value: "Milestone",     icon: "🎯", label: "Milestone",        description: "Oracle-gated release" },
  { value: "MultiApproval", icon: "🔐", label: "Multi-Approval",   description: "M-of-N signer release" },
];

interface CreateVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicKey: string | null;
}

export function CreateVaultModal({ isOpen, onClose, publicKey }: CreateVaultModalProps) {
  const [form, setForm] = useState<CreateVaultForm>(DEFAULT_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleChange(field: keyof CreateVaultForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!publicKey) {
      setError("Connect your Freighter wallet first.");
      return;
    }
    if (!form.beneficiary || form.beneficiary.length !== 56) {
      setError("Enter a valid 56-character Stellar beneficiary address.");
      return;
    }
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      // TODO: Build and sign the Soroban transaction via Freighter.
      // This is a contributor opportunity (complexity: high).
      await new Promise((r) => setTimeout(r, 1500)); // simulate network delay
      alert("✅ Vault creation transaction signed! (Demo mode — connect contract for live tx)");
      onClose();
      setForm(DEFAULT_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create vault");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        id="create-vault-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="fixed right-0 top-0 h-full w-full max-w-lg bg-surface-card border-l border-surface-border z-50
                   flex flex-col shadow-2xl shadow-black/50 animate-slide-up overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-border">
          <div>
            <h2 id="modal-title" className="text-lg font-bold text-white">
              Create Vault
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Lock assets under a programmable condition
            </p>
          </div>
          <button
            id="close-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400
                       hover:text-white hover:bg-surface-hover transition-colors"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6 flex-1">
          {/* Vault Kind selector */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Vault Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {VAULT_KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  id={`vault-kind-${k.value.toLowerCase()}`}
                  onClick={() => handleChange("kind", k.value)}
                  className={`p-3 rounded-xl border text-left transition-all duration-200
                    ${form.kind === k.value
                      ? "border-vault-500 bg-vault-500/10 ring-1 ring-vault-500/30"
                      : "border-surface-border hover:border-vault-700/50 hover:bg-surface-hover"
                    }`}
                >
                  <div className="text-lg mb-1">{k.icon}</div>
                  <div className="text-xs font-semibold text-white">{k.label}</div>
                  <div className="text-[10px] text-gray-500 leading-tight">{k.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Creator (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Creator (You)
            </label>
            <input
              type="text"
              readOnly
              value={publicKey ?? "Connect wallet first"}
              className="input-field opacity-60 cursor-not-allowed font-mono text-xs"
            />
          </div>

          {/* Beneficiary */}
          <div>
            <label htmlFor="beneficiary" className="block text-sm font-medium text-gray-300 mb-1.5">
              Beneficiary Address
            </label>
            <input
              id="beneficiary"
              type="text"
              placeholder="G..."
              value={form.beneficiary}
              onChange={(e) => handleChange("beneficiary", e.target.value)}
              className="input-field font-mono text-sm"
              maxLength={56}
              required
            />
          </div>

          {/* Asset */}
          <div>
            <label htmlFor="asset" className="block text-sm font-medium text-gray-300 mb-1.5">
              Asset (SAC contract address)
            </label>
            <input
              id="asset"
              type="text"
              placeholder="C... or 'native' for XLM"
              value={form.asset}
              onChange={(e) => handleChange("asset", e.target.value)}
              className="input-field font-mono text-sm"
              required
            />
          </div>

          {/* Amount */}
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-300 mb-1.5">
              Amount (in stroops)
            </label>
            <input
              id="amount"
              type="number"
              placeholder="e.g. 5000000000 = 500 XLM"
              value={form.amount}
              onChange={(e) => handleChange("amount", e.target.value)}
              className="input-field"
              min="1"
              required
            />
            {form.amount && !isNaN(Number(form.amount)) && (
              <p className="text-xs text-gray-500 mt-1">
                ≈ {(Number(form.amount) / 1e7).toFixed(4)} XLM
              </p>
            )}
          </div>

          {/* Condition-specific fields */}
          {(form.kind === "TimeLock" || form.kind === "Vesting") && (
            <div>
              <label htmlFor="unlock_ledger" className="block text-sm font-medium text-gray-300 mb-1.5">
                Unlock Ledger Sequence
              </label>
              <input
                id="unlock_ledger"
                type="number"
                placeholder="e.g. 850000"
                value={form.unlock_ledger}
                onChange={(e) => handleChange("unlock_ledger", e.target.value)}
                className="input-field"
                min="1"
                required
              />
            </div>
          )}

          {form.kind === "Milestone" && (
            <div>
              <label htmlFor="oracle" className="block text-sm font-medium text-gray-300 mb-1.5">
                Oracle Address
              </label>
              <input
                id="oracle"
                type="text"
                placeholder="G... (authorised to approve)"
                value={form.oracle}
                onChange={(e) => handleChange("oracle", e.target.value)}
                className="input-field font-mono text-sm"
                maxLength={56}
                required
              />
            </div>
          )}

          {form.kind === "MultiApproval" && (
            <>
              <div>
                <label htmlFor="approvers" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Approver Addresses (comma-separated)
                </label>
                <textarea
                  id="approvers"
                  placeholder="GABC..., GDEF..."
                  value={form.approvers}
                  onChange={(e) => handleChange("approvers", e.target.value)}
                  className="input-field font-mono text-xs h-20 resize-none"
                  required
                />
              </div>
              <div>
                <label htmlFor="approvals_required" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Approvals Required (M)
                </label>
                <input
                  id="approvals_required"
                  type="number"
                  value={form.approvals_required}
                  onChange={(e) => handleChange("approvals_required", e.target.value)}
                  className="input-field"
                  min="1"
                  required
                />
              </div>
            </>
          )}

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3 mt-auto pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost flex-1"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              id="create-vault-submit"
              type="submit"
              className="btn-primary flex-1"
              disabled={isSubmitting || !publicKey}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing…
                </span>
              ) : (
                "Create Vault 🔐"
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
