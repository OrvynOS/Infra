# Agent IDs in Agentic Wallets: contract design

**Status:** design only, 2 December 2026. Nothing here has been built, deployed or audited.

## The problem

A Binance Agent ID (`alice.ai`) is an ERC-721 on BNB Chain. Binance keeps it in the owner's **Agentic Wallet**, and it can't be moved. An Orvyn agent has its own, separate wallet. Two of our contracts only look at wallets they already know:

| Contract | What it checks now | Result for an ID in an Agentic Wallet |
| --- | --- | --- |
| **OrvynID** (UUPS proxy) | The Agent ID's holder is the agent's wallet or its creator | Can't be recorded on the agent's token |
| **OrvynPay** (not upgradeable; its registry is immutable) | `registry.balanceOf(wallet) > 0` for both payer and payee | The agent's wallet can't pay or be paid |

Orvyn already confirms who owns the ID off chain (Binance sign-in, then `ownerOf`). What's missing is an on-chain link between an **Agent ID** and an **agent wallet**.

## What we checked

- **OrvynID storage (`forge inspect`):** `moving` is in slot 7 and uses 1 byte. `__gap` starts at slot 8 and has 43 slots. A new `address` declared straight after `moving` fits in slot 7, so `__gap` stays at 43.
- **OrvynID on BNB Chain (`0xB4b4…58fc`), 2 December 2026:** no tokens issued (`nextTokenId` is 1). Its owner is `0x7737…C886`, a wallet with **no contract code, so it isn't a multisig**. Whoever has that key can upgrade OrvynID.
- **OrvynPay:** it holds no funds between transactions, so there are no balances to move to a new version.
- **Binance signing** (`external-sign.md` in Binance's Skills Hub): an Agentic Wallet can sign EIP-712 data with `baw sign-message`, but only in **Developer Mode**. The owner turns that on in the Binance App and accepts a risk warning. It lasts 7 days, and each successful use extends it. It can't be turned on above a balance limit.

**Binance's docs don't say:** whether an Agentic Wallet is an EOA, a contract wallet or an EIP-7702 account, how `signatureRecovery` fits into the signature, or whether any EIP-712 domains are refused. These need testing with a real wallet (see [Tests before building](#tests-before-building)).

## Design in brief

1. **`AgentIdLinks`** is a new contract that links one Agent ID to one agent wallet. It can't be upgraded.
2. **OrvynID v2** is a proxy upgrade that also accepts a link.
3. **OrvynPay v2** is a new contract that also accepts a link, with addresses fixed at deployment.

A link has one of two kinds of proof:

| | **Signed** | **Attested** |
| --- | --- | --- |
| Who vouches for it | The Agentic Wallet, with an EIP-712 signature | Orvyn's attester key, after the owner signs in to Binance |
| Do you have to trust Orvyn? | No | Yes |
| What the owner does | Turns on Developer Mode and approves a signature | The current QR sign-in, and nothing more |
| Can it replace the other kind? | Yes, always | Never, while a Signed link is active |
| Good for | Everything | Badges, OrvynID and being allowed to use OrvynPay |
| **Can it decide where a payment to `alice.ai` goes?** | **Yes** | **Never** |

**Rule 1: an Attested link never decides where money goes.** If the attester key were stolen, the thief could add fake badges and let their own wallets use OrvynPay. They couldn't redirect payments meant for `alice.ai`.

**Rule 2: both sides have to agree.** The agent's wallet always has to accept the link, so nobody can attach an ID to a wallet, or replace its link, without its consent.

**Rule 3: every read checks the current holder.** A link only counts while `ownerOf(agentId)` is the holder it was made for. Orvyn doesn't have to notice a transfer or clean up after it.

## `AgentIdLinks`

```solidity
enum Proof { None, Attested, Signed }

struct Link {
    address wallet;    // the agent's wallet
    address holder;    // who held the Agent ID when it was linked
    address attester;  // zero for Signed
    uint64 linkedAt;
    Proof proof;
}

IAgentIdRegistry public immutable registry;
mapping(uint256 agentId => Link) private links;       // the latest link, live or not
mapping(address wallet => uint256 agentId) public idOfWallet;
mapping(uint256 agentId => uint256) public nonces;    // raised by every link and unlink
mapping(address attester => bool) public attesters;
```

### Signed messages

Domain: `name "Orvyn Agent ID Links"`, `version "1"`, plus the chain ID and contract address. That stops a signature being used on another chain or contract.

```
LinkAgentId(uint256 agentId,address holder,address wallet,uint256 nonce,uint256 deadline)    // the holder
AcceptLink(uint256 agentId,address holder,address wallet,uint256 nonce,uint256 deadline)     // the agent's wallet
AttestLink(uint256 agentId,address holder,address wallet,uint256 nonce,uint256 deadline)     // an attester
UnlinkAgentId(uint256 agentId,address holder,uint256 nonce,uint256 deadline)                 // the holder
```

- **Separate types** mean a signature made for one purpose can't be used for another.
- **`nonce` must equal `nonces[agentId]`.** Each link or unlink raises it, so all older signatures for that ID stop working.
- **`deadline` can be at most 15 minutes away.**
- **Checking signatures:** OpenZeppelin `SignatureChecker`, which handles EOAs and ERC-1271 wallets. The wallet can skip `AcceptLink` if it calls the function itself.

### Functions

| Function | Who can use it | Rules |
| --- | --- | --- |
| `linkSigned(agentId, wallet, deadline, holderSig, walletSig)` | Anyone can submit it | The signer of `holderSig` is the current `ownerOf(agentId)`, and the wallet accepts. Replaces any link this ID has |
| `linkAttested(agentId, holder, wallet, deadline, attesterSig, walletSig)` | Anyone can submit it | An active attester signs, `ownerOf(agentId) == holder`, and the wallet accepts. Reverts if the ID has **any active link** |
| `unlink(agentId)` | The wallet, or the ID's current holder | Works on either kind of link |
| `unlinkWithSig(agentId, deadline, holderSig)` | Anyone can submit it | The ID's current holder signs |
| `revokeAttested(agentId)` | The attester that made the link | Attested links only |
| `setAttester(address, bool)` | The owner | **Adding one takes 48 hours. Removing one is immediate** |

For both link functions:

- **One link each:** they revert if the wallet has an active link to a different ID. An inactive link is cleared first, in both directions.
- **Zero addresses:** `wallet` and `holder` can't be the zero address, and `ownerOf` reverting means "no holder".
- **Order:** all checks come first, then state changes, with no external calls after them. Every change emits an event.

### Reads

```solidity
/// The active link, or proof None.
function linkOf(uint256 agentId) external view returns (address wallet, address holder, Proof proof);

/// The Agent ID this wallet is linked to now, and how that was proved. proof None: no active link.
function agentIdOf(address wallet) external view returns (uint256 agentId, Proof proof);
```

A link is **active** only if all of these are true:

1. `ownerOf(agentId)` is still `link.holder`. If that call reverts, the link isn't active.
2. `idOfWallet[link.wallet] == agentId`.
3. It's Signed, or it's Attested and `attesters[link.attester]` is still true.

Because of the third check, **removing a stolen attester key switches off every link it made, all at once**, without going through them one by one. A key should never be added again after it's been removed, because that would switch its old links back on. The contract enforces this.

**Known limit:** if an ID moves away and later returns to the same holder, an old link becomes active again unless it was cleared or replaced. The same owner had already agreed to it, and they can unlink it. Binance says Agent IDs can't be moved, so we accept this.

## OrvynID v2 (upgrade)

```solidity
bool private moving;                 // slot 7, 1 byte (as now)
IAgentIdLinks public agentIdLinks;   // slot 7, the next 20 bytes
uint256[43] private __gap;           // slot 8, unchanged
```

- **`setAgentIdLinks(links)`:** only the owner can call it, and only once. The contract must have code and use the same registry as OrvynID. The upgrade sets it with `upgradeToAndCall`, so there's no time in between when it isn't set.
- **If the registry changes:** `setAgentIdRegistry` still exists. Links are ignored whenever the two registries are different.
- **`recordAgentId`** accepts the ID if its holder is the agent's wallet or its creator (as now), **or** `agentIdLinks.agentIdOf(wallet)` returns that ID with either proof.
- **`agentIdOf`** uses the same rule for `heldNow`. Its return values don't change, so current integrations keep working.
- **New: `agentIdProof(tokenId)`** returns `None`, `Held`, `Attested` or `Signed`, so apps can decide how much proof they need.

**Upgrade checks:** compare the two storage layouts automatically, and run the upgrade on a fork of BNB Chain. Every value must be the same before and after, and the implementation must stay locked against `initialize`.

## OrvynPay v2 (new contract)

- **Who can use it:** `hasAgentId(account)` is true if the account holds an Agent ID (as now), **or** has an active link of either kind. The payer and the payee both need it. The shielded pool will use the same shared code, but it isn't deployed.
- **Fixed addresses:** `registry` and `agentIdLinks` are both `immutable`. As with v1, nobody can swap them to lock people out.
- **Signed payments:** the EIP-712 version becomes `"2"`. Signatures for v1 don't work on v2, or the other way round.
- **Otherwise unchanged:** payments, tokens, nonces, cancellations and `ref`.

### Where a payment to `alice.ai` goes

Orvyn works this out **off chain**, and shows the full address in the preview and activity:

1. If the ID has an active **Signed** link, the money goes to the linked agent wallet.
2. Otherwise it goes to **the ID's current holder**, as it does now. That's the Agentic Wallet.
3. **Attested links are never used for this.** There must be a test that fails if they are.

Orvyn checks again just before sending. If the address has changed since the preview, the payment stops. The contract only ever pays the exact `to` address, never a name.

### Moving to v2

1. Deploy v2 alongside v1. There are no balances to move.
2. Add v2 to Orvyn's wallet rules, and to the **live Privy policies**. The policy change needs separate approval.
3. Point Orvyn's `ORVYN_PAY_CONTRACT` at v2, and send one small real payment each way.
4. Outside integrations can keep using v1. Nobody can pause it, and Orvyn will stop sending payments through it.

Approvals are for exact amounts, so v1 shouldn't have any unused allowance. Check the live agents before switching.

## What an attacker could do

| Attack | What happens |
| --- | --- |
| **The attester key is stolen** | They can create fake Attested links, but only for wallets that accept them and IDs with no active link. Those show a false badge and allow OrvynPay access. **They can't redirect payments or move funds.** Removing the key switches off all of its links |
| **A stolen key links an ID to stop its owner using it** | The ID's holder can call `unlink`, sign `UnlinkAgentId`, or replace the link with a Signed one. Those need Developer Mode, so **support must also be able to get that attester key removed** |
| **The owner key is stolen** | They could **replace OrvynID's code**. That's already true today, so fix it first (see below). On `AgentIdLinks`, they could remove attesters straight away, or add one after 48 hours. They can't change Signed links |
| **A person is tricked into scanning someone else's QR code** | It could create an Attested link to the attacker's agent. The app shows the pairing code and says to only scan a code you started yourself. The result is limited in the same way as a stolen attester key. Payments aren't redirected |
| **A person is tricked into signing** | The message names the agent wallet. The preview has to show it, the domain is specific to this contract, and it expires within 15 minutes. **A Signed link can redirect payments**, so the app has to make that clear |
| **A signature is reused, or copied from the mempool** | Nonces, deadlines and separate message types limit it. Submitting one for someone else does exactly what they signed for |
| **The ID is transferred** | The link stops counting in the same block |
| **The registry fails** | Links don't count and payments are refused. Nothing is locked up, because these contracts hold no funds |
| **An agent's wallet is replaced** | Links don't move automatically. The new wallet has to be linked again. That's deliberate, because a new wallet has to agree |

## Before deploying anything

1. **Move ownership to a multisig, with a timelock on upgrades.** Suggested: 2 of 3 signers, with a 48-hour delay. `Ownable2Step` means the new owner has to accept the transfer. Use the same multisig for `AgentIdLinks` and OrvynPay v2. Removing an attester has to stay immediate, so that needs its own path with no timelock.
2. **Give the attester its own key**, kept in a KMS or HSM and never reused as the operator, issuer or deployer key. Limit how many attestations it makes, log each one, and raise an alert for anything unexpected.
3. **Get an independent audit** of `AgentIdLinks`, OrvynID v2 and OrvynPay v2, and fix what it finds.

## Tests before building

These need the project owner's own Agentic Wallet. They cost nothing and don't send a transaction:

1. Check whether the wallet has code on BNB Chain. That shows whether it's an EOA, a contract wallet or an EIP-7702 account.
2. Turn on Developer Mode, sign a harmless `LinkAgentId` message for a test contract address, and check it with `SignatureChecker` on a local fork. This shows how `signatureRecovery` is used.
3. Check whether Binance refuses this domain, or marks it as high risk.
4. Turn Developer Mode off again.

**If signing can't be made reliable, launch with Attested links only.** Rule 1 keeps that safe. Payments to `alice.ai` go to the Agentic Wallet, and Signed links can't be created until signing works.

## Contract tests

- **Unit:** every rule above, for EOA and ERC-1271 signers. That includes the wrong signer, type, nonce, chain, contract or deadline, and registry calls that revert.
- **Fuzz and invariants:** an active link is always one-to-one in both directions. An Attested link never replaces an active one. No link is active unless its stored holder is the current owner. A wallet is never linked without agreeing. A removed attester has no active links, and can't be added again.
- **Payments:** Attested links never change where a payment to `name.ai` goes, and an address that changes after the preview stops the payment.
- **On a fork of BNB Chain:** the OrvynID upgrade against the live proxy, and real payments through OrvynPay v2.
- **Static analysis:** Slither, with every finding fixed or explained.

## Order of work

1. Run the Agentic Wallet tests above.
2. Move ownership to a multisig with a timelock. **This is worth doing even if the rest doesn't go ahead.**
3. Build the contracts and tests, and run them on a fork.
4. Get the audit and fix what it finds.
5. Deploy `AgentIdLinks`, upgrade OrvynID, then deploy OrvynPay v2. **The owner approves each step separately.**
6. Switch Orvyn over after the live Privy policy change, starting with one agent.

## Decisions needed

1. **Proof:** support both kinds (recommended), or only Signed links? Signed only is safer, but people would need Developer Mode to use their ID on chain.
2. **Multisig:** who are the signers, and how many need to approve?
3. **Should Attested agents be able to use OrvynPay?** Recommended: yes. A link only lets a wallet use OrvynPay. It never decides where money goes.
4. **Audit:** who will do it, and what's the budget?
