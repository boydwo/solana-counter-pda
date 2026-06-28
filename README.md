# PDA Counter — Solana / Anchor

A per-wallet counter stored in a **Program Derived Address (PDA)**. Each wallet
owns exactly one counter account, derived from the seeds `[b"counter", authority]`.
The `initialize` instruction creates that PDA (storing the owner, the count and
the canonical bump), and `increment` mutates the stored state by adding 1 — only
the owning authority can do it, enforced by `has_one` plus the PDA seeds.

## Devnet deployment

| | |
|---|---|
| **Program ID** | `66Lc46KYADAyfqSC8LUhtztiYCMTmLYjBQpj6Kw3rpxA` |
| **Cluster** | devnet |
| **Authority** | `6to56PxGbT9YPKd8gFF7DVinMsHcRHkxbxERMfbvGFcB` |

- Program on Explorer: <https://explorer.solana.com/address/66Lc46KYADAyfqSC8LUhtztiYCMTmLYjBQpj6Kw3rpxA?cluster=devnet>
- `initialize` transaction: <https://explorer.solana.com/tx/59NMmBQygL4fyKLrCgWEgcbTJidmU1xtmgv6Rx7SFAQHbohxW8DSVyG6PNqLLLy4NtNdzXt5D1MDQCG8ADQofoJB?cluster=devnet>
- `increment` transaction: <https://explorer.solana.com/tx/rLXf3g2GZYc2UAQcdi5DXoVBQXfBeQA8RUYxLZJWWDUQpMNqSc85Ly8deVRTUM99w6fk4K8ZSUrmfUtAMpPeeWt?cluster=devnet>

## Account model

```text
Counter (PDA: seeds = ["counter", authority])
├── authority : Pubkey   # owner of this counter
├── count     : u64      # the value
└── bump      : u8       # canonical bump, stored to save CUs
```

- `initialize` — `init` the PDA, set `authority`, `count = 0`, store the bump
- `increment` — `mut` the PDA validated by `has_one = authority` + `seeds`/`bump`,
  then `count = count.checked_add(1)` (overflow-safe)

## Layout

```text
programs/pda_counter/src/lib.rs   # the program (initialize + increment)
tests/pda_counter.ts              # test for the initialize -> increment flow
app/interact.ts                   # script that calls the program on devnet
target/idl/pda_counter.json       # IDL used by the client
tools/solana-ai-kit/              # vendored Solana AI Kit (used while building)
```

## Running

Requirements: Rust, Solana CLI and Anchor 0.30.1.

```bash
# build
anchor build

# tests (local validator)
anchor test

# interact with the program already deployed on devnet
ANCHOR_PROVIDER_URL=https://api.devnet.solana.com \
ANCHOR_WALLET=~/.config/solana/id.json \
yarn ts-node app/interact.ts
```

## Tooling — Solana AI Kit

This project was built using [`solanabr/solana-ai-kit`](https://github.com/solanabr/solana-ai-kit),
vendored locally under `tools/solana-ai-kit/` (kept inside this repo only, not
installed globally). Its Anchor guidance shaped the program design:

- store the **canonical bump** in the account (saves ~1500 CU per access)
- validate ownership with **`has_one = authority`** alongside the **PDA seeds**
- derive account size with **`#[derive(InitSpace)]`** instead of hand-counting bytes
- emit **events** on state changes and use a typed **`#[error_code]`** enum
