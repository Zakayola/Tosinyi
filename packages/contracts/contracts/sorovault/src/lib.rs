//! SoroVault — Programmable Asset Vault & Conditional Release Protocol
//!
//! Repository: https://github.com/zakayola/sorovault
//! Author:     AlAfiz <https://github.com/AlAfiz>
//! License:    MIT
//!
//! # Overview
//! SoroVault allows any Stellar account to create a *vault* that holds assets
//! under a programmatic lock condition.  Four vault types are supported:
//!
//! | Type           | Release condition                              |
//! |----------------|------------------------------------------------|
//! | `TimeLock`     | After a specific ledger sequence number        |
//! | `Vesting`      | Linear drip between `start_ledger..end_ledger` |
//! | `Milestone`    | Unlocked by an authorised oracle address       |
//! | `MultiApproval`| M-of-N approvals from a signer set             |
//!
//! # Storage layout
//! - `DataKey::VaultCount`              → u64   (monotonic counter, auto-incremented)
//! - `DataKey::Vault(vault_id: u64)`    → VaultState
//!
//! # Contributor Guide
//! Issues tagged `Stellar Wave` + `contracts` are scoped to this file.
//! See CONTRIBUTING.md for complexity labels and Drips point weights.

#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype,
    Address, Env, Symbol, Vec,
};

// ──────────────────────────────────────────────
//  Storage keys
// ──────────────────────────────────────────────

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    /// Monotonic vault counter — next vault will use this value as its ID.
    VaultCount,
    /// Per-vault state, keyed by the vault's unique u64 ID.
    Vault(u64),
}

// ──────────────────────────────────────────────
//  Domain types
// ──────────────────────────────────────────────

/// The four release-condition strategies supported by SoroVault.
///
/// Contributor opportunity (complexity: medium / high):
/// - Add a new `PriceOracle` variant that reads a Soroban oracle contract.
#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum VaultKind {
    /// Release after `unlock_ledger` ledger sequence.
    TimeLock,
    /// Linear drip between `unlock_ledger` (start) and a `vesting_end` ledger.
    /// Contributor TODO: store `vesting_end` and drip fraction in VaultState.
    Vesting,
    /// Release when the designated oracle/admin calls `approve_milestone`.
    Milestone,
    /// Release when `approvals_received` reaches `approvals_required`.
    MultiApproval,
}

/// Lifecycle status of a vault.
///
/// Contributor opportunity (complexity: trivial):
/// - Add a `Disputed` variant and the corresponding transition logic.
#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum VaultStatus {
    /// Vault is active and the asset is locked.
    Active,
    /// The release condition has been met; funds can be withdrawn.
    Unlocked,
    /// Beneficiary has withdrawn all funds.
    Claimed,
    /// Creator has reclaimed funds before unlock (only for TimeLock/Vesting).
    Cancelled,
}

/// Full state record stored on-chain for every vault.
///
/// Fields are deliberately flat (no nested structs) to keep the storage
/// footprint minimal and to simplify future contract upgrades.
#[contracttype]
#[derive(Clone, Debug)]
pub struct VaultState {
    /// Unique numeric identifier (assigned by contract, monotonically increasing).
    pub id: u64,
    /// Account that created and funded this vault.
    pub creator: Address,
    /// Account entitled to withdraw once the condition is satisfied.
    pub beneficiary: Address,
    /// Stellar asset contract address (use the XLM SAC address for native XLM).
    pub asset: Address,
    /// Total amount deposited into the vault (in stroops / base units).
    pub amount: i128,
    /// Which release strategy governs this vault.
    pub kind: VaultKind,
    /// Current lifecycle status.
    pub status: VaultStatus,
    /// Semantics vary by `kind`:
    ///   - TimeLock  → the ledger sequence after which withdraw is permitted
    ///   - Vesting   → start ledger for the drip schedule
    ///   - Milestone → unused (set to 0)
    ///   - Multi     → unused (set to 0)
    pub unlock_ledger: u32,
    /// MultiApproval only: how many approvals are required to unlock.
    pub approvals_required: u32,
    /// MultiApproval only: how many approvals have been collected so far.
    pub approvals_received: u32,
    /// MultiApproval only: ordered list of authorised approver addresses.
    pub approvers: Vec<Address>,
    /// Milestone only: the address authorised to call `approve_milestone`.
    pub oracle: Address,
    /// Ledger sequence when this vault was created (for audit/indexing).
    pub created_at: u32,
}

// ──────────────────────────────────────────────
//  Contract
// ──────────────────────────────────────────────

#[contract]
pub struct SoroVaultContract;

#[contractimpl]
impl SoroVaultContract {
    // ──────────────────────────────────────────
    //  Initialisation
    // ──────────────────────────────────────────

    /// Initialise the contract by setting the vault counter to zero.
    ///
    /// Must be called exactly once after deployment.  Subsequent calls are
    /// rejected with a panic to prevent counter reset attacks.
    pub fn initialize(env: Env) {
        if env.storage().instance().has(&DataKey::VaultCount) {
            panic!("SoroVault: already initialised");
        }
        env.storage()
            .instance()
            .set(&DataKey::VaultCount, &0u64);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "init")),
            env.ledger().sequence(),
        );
    }

    // ──────────────────────────────────────────
    //  Vault lifecycle
    // ──────────────────────────────────────────

    /// Create a new **TimeLock** vault.
    ///
    /// The creator must have authorised a token transfer of `amount` to this
    /// contract's address before calling this function.
    ///
    /// # Parameters
    /// - `creator`       — funding account (must be the tx signer)
    /// - `beneficiary`   — account that may withdraw after unlock
    /// - `asset`         — Soroban token/SAC contract address
    /// - `amount`        — amount in base units (stroops for XLM)
    /// - `unlock_ledger` — ledger sequence after which withdraw is allowed
    ///
    /// # Returns
    /// The newly assigned vault ID (u64).
    ///
    /// # Contributor opportunities
    /// - (trivial)  Add an assertion that `unlock_ledger > env.ledger().sequence()`
    /// - (medium)   Add a `create_vesting` constructor with `vesting_end` param
    pub fn create_timelock(
        env: Env,
        creator: Address,
        beneficiary: Address,
        asset: Address,
        amount: i128,
        unlock_ledger: u32,
    ) -> u64 {
        creator.require_auth();

        if amount <= 0 {
            panic!("SoroVault: amount must be positive");
        }

        // Pull tokens from creator into the contract.
        let token = soroban_sdk::token::Client::new(&env, &asset);
        token.transfer(&creator, &env.current_contract_address(), &amount);

        let vault_id = Self::_next_vault_id(&env);
        let state = VaultState {
            id: vault_id,
            creator: creator.clone(),
            beneficiary,
            asset,
            amount,
            kind: VaultKind::TimeLock,
            status: VaultStatus::Active,
            unlock_ledger,
            approvals_required: 0,
            approvals_received: 0,
            approvers: Vec::new(&env),
            oracle: creator, // unused for TimeLock; set to creator as placeholder
            created_at: env.ledger().sequence(),
        };

        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "created")),
            vault_id,
        );

        vault_id
    }

    /// Create a new **Milestone** vault.
    ///
    /// The `oracle` address must call `approve_milestone(vault_id)` to unlock.
    ///
    /// # Contributor opportunities
    /// - (medium) Add expiry: if no approval by `expiry_ledger`, creator can cancel
    pub fn create_milestone(
        env: Env,
        creator: Address,
        beneficiary: Address,
        asset: Address,
        amount: i128,
        oracle: Address,
    ) -> u64 {
        creator.require_auth();

        if amount <= 0 {
            panic!("SoroVault: amount must be positive");
        }

        let token = soroban_sdk::token::Client::new(&env, &asset);
        token.transfer(&creator, &env.current_contract_address(), &amount);

        let vault_id = Self::_next_vault_id(&env);
        let state = VaultState {
            id: vault_id,
            creator,
            beneficiary,
            asset,
            amount,
            kind: VaultKind::Milestone,
            status: VaultStatus::Active,
            unlock_ledger: 0,
            approvals_required: 0,
            approvals_received: 0,
            approvers: Vec::new(&env),
            oracle,
            created_at: env.ledger().sequence(),
        };

        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "created")),
            vault_id,
        );

        vault_id
    }

    /// Create a new **MultiApproval** vault.
    ///
    /// # Contributor opportunities
    /// - (high) Implement the full MultiApproval vault type end-to-end,
    ///          including `submit_approval` and the M-of-N threshold check.
    pub fn create_multi_approval(
        env: Env,
        creator: Address,
        beneficiary: Address,
        asset: Address,
        amount: i128,
        approvers: Vec<Address>,
        approvals_required: u32,
    ) -> u64 {
        creator.require_auth();

        if amount <= 0 {
            panic!("SoroVault: amount must be positive");
        }
        if approvals_required == 0 || approvals_required > approvers.len() as u32 {
            panic!("SoroVault: invalid approvals_required threshold");
        }

        let token = soroban_sdk::token::Client::new(&env, &asset);
        token.transfer(&creator, &env.current_contract_address(), &amount);

        let vault_id = Self::_next_vault_id(&env);
        let oracle_placeholder = creator.clone();
        let state = VaultState {
            id: vault_id,
            creator,
            beneficiary,
            asset,
            amount,
            kind: VaultKind::MultiApproval,
            status: VaultStatus::Active,
            unlock_ledger: 0,
            approvals_required,
            approvals_received: 0,
            approvers,
            oracle: oracle_placeholder,
            created_at: env.ledger().sequence(),
        };

        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "created")),
            vault_id,
        );

        vault_id
    }

    // ──────────────────────────────────────────
    //  Release actions
    // ──────────────────────────────────────────

    /// Withdraw funds from a TimeLock or Vesting vault once `unlock_ledger`
    /// has passed.
    ///
    /// # Contributor opportunities
    /// - (medium) Add partial withdrawal logic for Vesting vaults (drip fraction).
    pub fn withdraw(env: Env, beneficiary: Address, vault_id: u64) {
        beneficiary.require_auth();

        let mut state: VaultState = env
            .storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .unwrap_or_else(|| panic!("SoroVault: vault not found"));

        if state.beneficiary != beneficiary {
            panic!("SoroVault: caller is not the beneficiary");
        }
        if state.status != VaultStatus::Active && state.status != VaultStatus::Unlocked {
            panic!("SoroVault: vault is not withdrawable");
        }

        match state.kind {
            VaultKind::TimeLock | VaultKind::Vesting => {
                if env.ledger().sequence() < state.unlock_ledger {
                    panic!("SoroVault: timelock has not expired yet");
                }
            }
            VaultKind::Milestone | VaultKind::MultiApproval => {
                if state.status != VaultStatus::Unlocked {
                    panic!("SoroVault: vault has not been unlocked by the oracle/approvers");
                }
            }
        }

        let token = soroban_sdk::token::Client::new(&env, &state.asset);
        token.transfer(&env.current_contract_address(), &beneficiary, &state.amount);

        state.status = VaultStatus::Claimed;
        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "claimed")),
            vault_id,
        );
    }

    /// Oracle approves a Milestone vault, transitioning it to `Unlocked`.
    pub fn approve_milestone(env: Env, oracle: Address, vault_id: u64) {
        oracle.require_auth();

        let mut state: VaultState = env
            .storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .unwrap_or_else(|| panic!("SoroVault: vault not found"));

        if state.kind != VaultKind::Milestone {
            panic!("SoroVault: vault is not a Milestone vault");
        }
        if state.oracle != oracle {
            panic!("SoroVault: caller is not the authorised oracle");
        }
        if state.status != VaultStatus::Active {
            panic!("SoroVault: vault is not active");
        }

        state.status = VaultStatus::Unlocked;
        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "unlocked")),
            vault_id,
        );
    }

    /// Submit one approval for a MultiApproval vault.
    /// Automatically transitions to `Unlocked` when threshold is reached.
    ///
    /// # Contributor opportunities
    /// - (medium) Prevent double-approval from the same approver address.
    pub fn submit_approval(env: Env, approver: Address, vault_id: u64) {
        approver.require_auth();

        let mut state: VaultState = env
            .storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .unwrap_or_else(|| panic!("SoroVault: vault not found"));

        if state.kind != VaultKind::MultiApproval {
            panic!("SoroVault: vault is not a MultiApproval vault");
        }
        if state.status != VaultStatus::Active {
            panic!("SoroVault: vault is not active");
        }
        if !state.approvers.contains(&approver) {
            panic!("SoroVault: caller is not an authorised approver");
        }

        state.approvals_received += 1;

        if state.approvals_received >= state.approvals_required {
            state.status = VaultStatus::Unlocked;
            env.events().publish(
                (Symbol::new(&env, "sorovault"), Symbol::new(&env, "unlocked")),
                vault_id,
            );
        }

        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);
    }

    /// Allow the creator to cancel an Active TimeLock vault and reclaim funds.
    ///
    /// # Contributor opportunities
    /// - (trivial) Add a check that only TimeLock/Vesting vaults can be cancelled.
    pub fn cancel(env: Env, creator: Address, vault_id: u64) {
        creator.require_auth();

        let mut state: VaultState = env
            .storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .unwrap_or_else(|| panic!("SoroVault: vault not found"));

        if state.creator != creator {
            panic!("SoroVault: caller is not the vault creator");
        }
        if state.status != VaultStatus::Active {
            panic!("SoroVault: only active vaults can be cancelled");
        }
        if state.kind == VaultKind::Milestone || state.kind == VaultKind::MultiApproval {
            panic!("SoroVault: Milestone and MultiApproval vaults cannot be unilaterally cancelled");
        }

        let token = soroban_sdk::token::Client::new(&env, &state.asset);
        token.transfer(&env.current_contract_address(), &creator, &state.amount);

        state.status = VaultStatus::Cancelled;
        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), &state);

        env.events().publish(
            (Symbol::new(&env, "sorovault"), Symbol::new(&env, "cancelled")),
            vault_id,
        );
    }

    // ──────────────────────────────────────────
    //  Read-only queries
    // ──────────────────────────────────────────

    /// Return the full state of a vault by its ID.
    pub fn get_vault(env: Env, vault_id: u64) -> VaultState {
        env.storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .unwrap_or_else(|| panic!("SoroVault: vault not found"))
    }

    /// Return the current vault counter (total vaults ever created).
    pub fn vault_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::VaultCount)
            .unwrap_or(0u64)
    }

    // ──────────────────────────────────────────
    //  Internal helpers
    // ──────────────────────────────────────────

    fn _next_vault_id(env: &Env) -> u64 {
        let current: u64 = env
            .storage()
            .instance()
            .get(&DataKey::VaultCount)
            .unwrap_or(0u64);
        let next = current + 1;
        env.storage()
            .instance()
            .set(&DataKey::VaultCount, &next);
        current
    }
}

// ════════════════════════════════════════════════════════════════════════════
//  Tests
// ════════════════════════════════════════════════════════════════════════════

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::{Address as _, Ledger},
        token::{Client as TokenClient, StellarAssetClient},
        Address, Env,
    };

    /// Helper: deploy a test SAC token and mint `amount` to `to`.
    fn create_token<'a>(env: &Env, admin: &Address) -> (Address, TokenClient<'a>, StellarAssetClient<'a>) {
        let contract_id = env.register_stellar_asset_contract_v2(admin.clone());
        let token = TokenClient::new(env, &contract_id.address());
        let token_admin = StellarAssetClient::new(env, &contract_id.address());
        (contract_id.address(), token, token_admin)
    }

    #[test]
    fn test_initialize() {
        let env = Env::default();
        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();
        assert_eq!(client.vault_count(), 0);
    }

    #[test]
    #[should_panic(expected = "already initialised")]
    fn test_double_initialize_panics() {
        let env = Env::default();
        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();
        client.initialize(); // must panic
    }

    #[test]
    fn test_create_and_withdraw_timelock() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();

        let creator = Address::generate(&env);
        let beneficiary = Address::generate(&env);
        let admin = Address::generate(&env);

        let (asset_id, token, token_admin) = create_token(&env, &admin);
        token_admin.mint(&creator, &1_000_i128);

        // Create vault at ledger 100, unlocking at 200
        env.ledger().with_mut(|l| l.sequence_number = 100);
        let unlock_at: u32 = 200;
        let vault_id = client.create_timelock(
            &creator,
            &beneficiary,
            &asset_id,
            &500_i128,
            &unlock_at,
        );

        assert_eq!(vault_id, 0);
        assert_eq!(client.vault_count(), 1);
        assert_eq!(token.balance(&creator), 500);

        // Advance ledger past unlock point and withdraw
        env.ledger().with_mut(|l| l.sequence_number = 201);
        client.withdraw(&beneficiary, &vault_id);

        assert_eq!(token.balance(&beneficiary), 500);
        let state = client.get_vault(&vault_id);
        assert_eq!(state.status, VaultStatus::Claimed);
    }

    /// Withdraw before the timelock expires must be rejected.
    #[test]
    #[should_panic(expected = "timelock has not expired yet")]
    fn test_withdraw_before_unlock_panics() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();

        let creator = Address::generate(&env);
        let beneficiary = Address::generate(&env);
        let admin = Address::generate(&env);

        let (asset_id, _token, token_admin) = create_token(&env, &admin);
        token_admin.mint(&creator, &1_000_i128);

        env.ledger().with_mut(|l| l.sequence_number = 100);
        let vault_id = client.create_timelock(
            &creator,
            &beneficiary,
            &asset_id,
            &500_i128,
            &500_u32, // unlock at ledger 500, still at 100
        );

        // This must panic — ledger is 100, unlock is 500
        client.withdraw(&beneficiary, &vault_id);
    }

    #[test]
    fn test_milestone_vault_flow() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();

        let creator = Address::generate(&env);
        let beneficiary = Address::generate(&env);
        let oracle = Address::generate(&env);
        let admin = Address::generate(&env);

        let (asset_id, token, token_admin) = create_token(&env, &admin);
        token_admin.mint(&creator, &1_000_i128);

        let vault_id = client.create_milestone(
            &creator,
            &beneficiary,
            &asset_id,
            &300_i128,
            &oracle,
        );

        // Oracle approves
        client.approve_milestone(&oracle, &vault_id);

        let state = client.get_vault(&vault_id);
        assert_eq!(state.status, VaultStatus::Unlocked);

        client.withdraw(&beneficiary, &vault_id);
        assert_eq!(token.balance(&beneficiary), 300);
    }

    #[test]
    fn test_cancel_timelock() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(SoroVaultContract, ());
        let client = SoroVaultContractClient::new(&env, &contract_id);
        client.initialize();

        let creator = Address::generate(&env);
        let beneficiary = Address::generate(&env);
        let admin = Address::generate(&env);

        let (asset_id, token, token_admin) = create_token(&env, &admin);
        token_admin.mint(&creator, &1_000_i128);

        env.ledger().with_mut(|l| l.sequence_number = 50);
        let vault_id = client.create_timelock(
            &creator,
            &beneficiary,
            &asset_id,
            &400_i128,
            &500_u32,
        );

        client.cancel(&creator, &vault_id);
        assert_eq!(token.balance(&creator), 600 + 400); // original 600 remaining + 400 returned
        let state = client.get_vault(&vault_id);
        assert_eq!(state.status, VaultStatus::Cancelled);
    }
}
