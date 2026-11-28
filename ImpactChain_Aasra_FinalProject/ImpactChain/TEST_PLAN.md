# ImpactChain — Manual Test Matrix and Evidence Checklist

**Current status (28 November 2026):** The student reports compiling the contracts, testing the basic token claim/donation/release cycle in Remix VM, and completing a live Sepolia website claim of 100 AAS, a 10 AAS Roshni donation and a 5 AAS owner-authorized release. These manual results are **student-reported**, not independently audited. Other tests remain untested unless explicitly recorded. The actual transaction hashes were not provided here.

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

**Evidence standard:** "Passed (reported)" means the student completed and described that step in the guided walkthrough. "Not tested" means the specific case was not reported, even if the contract code intends to support it. Add actual transaction hashes from Sepolia Etherscan before representing individual cases as independently verified.

| # | Test case | Expected result | Actual result / evidence |
|---:|---|---|---|
| 1 | Wrong network connection | Prompt/switch to Sepolia | Not tested |
| 2 | Connect website to Sepolia wallet | Wallet address shown | **Passed (reported)** — Step 10 |
| 3 | Claim 100 AAS on Sepolia | Token balance +100 AAS | **Passed (reported)** — Step 11; hash not recorded |
| 4 | Claim again with same wallet on Sepolia | Reverts, no extra tokens | Not tested on Sepolia; duplicate claim was tested in Remix VM |
| 5 | Donate **10 AAS** to Roshni | Approve as required, then vault donation | **Passed (reported)** — Step 11; hash not recorded |
| 6 | Donate to Sehat using same wallet | Separate campaign totals | Not tested |
| 7 | Badge recognition at 10/30/75 cumulative AAS | Correct tier displayed | Not separately verified; 10 AAS is Supporter threshold |
| 8 | Visit transparency without connecting a wallet | Public totals load from configured RPC | Not tested separately |
| 9 | Non-owner attempts release | On-chain revert | Not tested on Sepolia |
| 10 | Owner attempts over-release | On-chain revert | Not tested on Sepolia |
| 11 | Owner attempts release with blank reason | On-chain revert | Not tested on Sepolia |
| 12 | Owner releases **5 AAS** to Roshni | Recipient +5 AAS; held −5; released +5 | **Passed (reported)** — Step 12; hash not recorded |
| 13 | Refresh website after transaction | Totals persist from blockchain | Not separately verified |
| 14 | Check release on Sepolia Etherscan | Matching confirmed transaction | **Passed (reported)** — user captured `06-etherscan.png`; hash not recorded |
| 15 | Test mobile browser at 375px | No horizontal overflow | Not tested against deployed site |

**Reported Roshni balances after the Step 12 release:** **10 AAS donated = 5 AAS held + 5 AAS released** (assuming no other Roshni activity).

## Key accounting invariant

For each campaign:

```text
Cumulative Donated = Still Held + Cumulative Released
```

The accounting applies to calls through `ImpactVault.donate()` and `ImpactVault.releaseFunds()`, not unsolicited AAS transfers directly to the contract.

## Screenshot evidence

The student reports saving six screenshots from the live website and public explorer and uploaded these files to the repository:

1. `screenshots/01-homepage.png` — homepage
2. `screenshots/02-campaigns.png` — five cause cards
3. `screenshots/03-my-impact.png` — wallet and donor dashboard
4. `screenshots/04-transparency.png` — donated, held and released totals
5. `screenshots/05-admin.png` — admin release interface
6. `screenshots/06-etherscan.png` — public Sepolia explorer evidence

The six files' existence has been checked in GitHub; their images and exact transaction hashes have **not** been independently inspected as part of this documentation update. Do not confuse them with earlier generated design previews.

### Optional final evidence log

| Transaction | Sepolia transaction hash |
|---|---|
| Claim 100 AAS | Not entered |
| Approve vault for 10 AAS | Not entered |
| Donate 10 AAS to Roshni | Not entered |
| Release 5 AAS to Roshni | Not entered |

Copy hashes from your MetaMask activity or Etherscan transaction pages. Never copy a private key or seed phrase.
