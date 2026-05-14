#!/usr/bin/env bash
# =============================================================================
#  SoroVault — Soroban Contract Deployment Script (Testnet)
#  Repository: https://github.com/zakayola/sorovault
#  Maintainer: AlAfiz <https://github.com/AlAfiz>
# =============================================================================
set -euo pipefail

# ── Configuration ────────────────────────────────────────────────────────────
NETWORK="${STELLAR_NETWORK:-testnet}"
RPC_URL="${RPC_URL:-https://soroban-testnet.stellar.org}"
NETWORK_PASSPHRASE="${NETWORK_PASSPHRASE:-Test SDF Network ; September 2015}"
SOURCE_ACCOUNT="${SOURCE_ACCOUNT:-sorovault-deployer}"   # stellar-cli identity name
WASM_PATH="target/wasm32-unknown-unknown/release/sorovault.wasm"
CONTRACT_ID_FILE=".sorovault_contract_id"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║        SoroVault — Testnet Deployment            ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Network  : $NETWORK"
echo "║  RPC      : $RPC_URL"
echo "║  Account  : $SOURCE_ACCOUNT"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Step 1: Build ─────────────────────────────────────────────────────────────
echo "▶  Building WASM (release)..."
cargo build --target wasm32-unknown-unknown --release 2>&1

if [ ! -f "$WASM_PATH" ]; then
  echo "✗  Build failed — WASM artifact not found at $WASM_PATH"
  exit 1
fi
echo "✔  Build succeeded: $WASM_PATH"
echo ""

# ── Step 2: Upload WASM ───────────────────────────────────────────────────────
echo "▶  Uploading WASM to $NETWORK..."
WASM_HASH=$(stellar contract upload \
  --network "$NETWORK" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  --source "$SOURCE_ACCOUNT" \
  --wasm "$WASM_PATH" \
  2>&1 | tail -1)

echo "✔  WASM hash: $WASM_HASH"
echo ""

# ── Step 3: Deploy contract ───────────────────────────────────────────────────
echo "▶  Deploying contract..."
CONTRACT_ID=$(stellar contract deploy \
  --network "$NETWORK" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  --source "$SOURCE_ACCOUNT" \
  --wasm-hash "$WASM_HASH" \
  2>&1 | tail -1)

echo "✔  Contract ID: $CONTRACT_ID"
echo "$CONTRACT_ID" > "$CONTRACT_ID_FILE"
echo ""

# ── Step 4: Initialize contract ───────────────────────────────────────────────
echo "▶  Initializing contract..."
stellar contract invoke \
  --network "$NETWORK" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  --source "$SOURCE_ACCOUNT" \
  --id "$CONTRACT_ID" \
  -- initialize

echo "✔  Contract initialized!"
echo ""

# ── Done ──────────────────────────────────────────────────────────────────────
echo "══════════════════════════════════════════════════════"
echo "  Deployment complete 🎉"
echo "  Contract ID : $CONTRACT_ID"
echo "  Saved to    : $CONTRACT_ID_FILE"
echo ""
echo "  Next: copy the contract ID to your .env file:"
echo "    SOROVAULT_CONTRACT_ID=$CONTRACT_ID"
echo "══════════════════════════════════════════════════════"
