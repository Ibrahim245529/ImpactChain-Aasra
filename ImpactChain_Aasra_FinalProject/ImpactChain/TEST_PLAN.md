# ImpactChain — Manual Test Matrix and Evidence Checklist

**Status when packaged:** JavaScript helper tests can run locally. Solidity contracts still require compilation/testing in Remix, and public Sepolia transactions still require a user-controlled wallet. Record actual outcomes below rather than assuming they passed.

## Frontend helper tests

Run from the project root with Node 18+: `node --test tests/frontend.test.cjs`

These check valid token input strings, invalid/zero input rejection, badge thresholds, goal bar clamping, HTML escaping of public explanations, and wallet-address shortening.

## Smart-contract smoke test in Remix VM

1. Copy/import `tests/ImpactChainSelfTest.sol` in Remix.
2. Compile **0.8.24**, allowing Remix to fetch the pinned OpenZeppelin library.
3. Deploy `ImpactChainSelfTest` to a local **Remix VM**.
4. Call `runAll()`. It deploys fresh test contracts and asserts:

   - Fixed 100,000 AAS reserve
   - 100 AAS claim per wallet
   - Duplicate claims blocked
   - Multiple campaigns and multiple donors accounted separately
   - Unauthorized release blocked
   - Releasing more than the campaign's held balance blocked
   - Successful release transfers AAS to the assigned recipient
   - Held + released = total donated
   - Ownership renunciation blocked

5. A successful transaction returns `true`. A failure reverts. Increase gas limit if required.

## Live Sepolia acceptance matrix

| # | Test case | Expected result | Actual result / tx hash |
|---:|---|---|---|
| 1 | Wrong network connection | Prompt/switch to Sepolia | Not yet tested |
| 2 | Connect donor wallet | Wallet address shown | Not yet tested |
| 3 | Claim 100 AAS first time | Token balance +100 AAS | Not yet tested |
| 4 | Claim again with same wallet | Reverts, no extra tokens | Not yet tested |
| 5 | Select Roshni, donate 25 AAS | Approve if needed, then vault donation | Not yet tested |
| 6 | Donate to Sehat using same wallet | Separate campaign totals | Not yet tested |
| 7 | Badge at 10/30/75 cumulative AAS | Correct tier displayed | Not yet tested |
| 8 | Visit transparency without wallet | Public totals load from configured RPC | Not yet tested |
| 9 | Non-owner attempts release | On-chain revert | Not yet tested |
| 10 | Owner attempts over-release | On-chain revert | Not yet tested |
| 11 | Owner attempts release with blank reason | On-chain revert | Not yet tested |
| 12 | Owner releases 10 AAS to Roshni | Recipient +10; held −10; released +10 | Not yet tested |
| 13 | Refresh website | Totals persist from blockchain | Not yet tested |
| 14 | Check Sepolia Etherscan | Matching events/transaction hashes | Not yet tested |
| 15 | Mobile browser at 375px | No horizontal content overflow | Not yet tested |

## Key accounting invariant

For each campaign:

```text
Cumulative Donated = Still Held + Cumulative Released
```

The accounting applies to calls through `ImpactVault.donate()` and `ImpactVault.releaseFunds()`, not unsolicited AAS transfers directly to the contract.

## Screenshot evidence

After **real** deployment, capture:

- Home page and all five cause cards
- Campaign donation form and confirmation, without secrets
- Completed AAS claim and token balance
- My Impact dashboard with earned badge
- Transparency Dashboard showing total donated/held/released
- Admin Panel with release transaction, explanation and recipient
- Sepolia Etherscan tx hash and event logs
- Remix compilation/deployment output
- GitHub repository URL and your public contract address

Preview screenshots in `screenshots/` are **design-only** and must not be presented as screenshots of a deployed dApp.
