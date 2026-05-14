/**
 * SoroVault — Freighter Wallet Integration
 *
 * All Freighter API calls are centralized here.
 * Import from this module — never call @stellar/freighter-api directly in components.
 *
 * Contributor opportunity (complexity: trivial):
 *   - Add a `getPublicKeyShort()` helper that returns "GCEZ...WNBE" format.
 * Contributor opportunity (complexity: medium):
 *   - Add a `signXdr()` wrapper that handles the Freighter signing flow.
 */

"use client";

export type FreighterNetwork = "TESTNET" | "MAINNET" | "FUTURENET";

export interface WalletState {
  isConnected: boolean;
  publicKey: string | null;
  network: FreighterNetwork | null;
  error: string | null;
}

/**
 * Check whether the Freighter extension is installed in the browser.
 */
export async function isFreighterInstalled(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const { isConnected } = await import("@stellar/freighter-api");
    const result = await isConnected();
    return result.isConnected ?? false;
  } catch {
    return false;
  }
}

/**
 * Request access to the Freighter wallet and return the public key.
 * Prompts the user if not already authorized.
 */
export async function connectWallet(): Promise<WalletState> {
  if (typeof window === "undefined") {
    return { isConnected: false, publicKey: null, network: null, error: "SSR context" };
  }

  try {
    const freighter = await import("@stellar/freighter-api");

    const connResult = await freighter.isConnected();
    if (!connResult.isConnected) {
      return {
        isConnected: false,
        publicKey: null,
        network: null,
        error: "Freighter is not installed. Please install it from freighter.app",
      };
    }

    const authResult = await freighter.requestAccess();
    if ("error" in authResult) {
      return { isConnected: false, publicKey: null, network: null, error: authResult.error };
    }

    const networkResult = await freighter.getNetwork();
    const network = ("error" in networkResult ? "TESTNET" : networkResult.network) as FreighterNetwork;

    return {
      isConnected: true,
      publicKey: authResult.address,
      network,
      error: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error connecting to Freighter";
    return { isConnected: false, publicKey: null, network: null, error: message };
  }
}

/**
 * Return the currently connected public key without prompting.
 * Returns null if no wallet is connected.
 */
export async function getConnectedPublicKey(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { getAddress } = await import("@stellar/freighter-api");
    const result = await getAddress();
    return "error" in result ? null : result.address;
  } catch {
    return null;
  }
}

/**
 * Shorten a Stellar public key for display: "GCEZ...WNBE"
 */
export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}
