# ImpactChain — Aasra: Every Contribution Counts

> **MG3012 Final Project | Blockchain Technology for Business | Fall 2026**  
> **Educational testnet prototype; does not accept real donations.**

## What is ImpactChain?

ImpactChain is a responsive decentralized application (dApp) for tracking **demonstration token donations** across five fictional campaigns inspired by community initiatives in Pakistan. A custom **ERC-20 Aasra (AAS)** token is used for donations. The public can inspect totals held and released by a smart-contract vault and review transactions on Sepolia Etherscan.

ImpactChain proves **on-chain token movements**, not how real-world charities spend their funds. The photographs are **illustrative generated imagery**, not actual campaign beneficiaries.

## Live deployment — Ethereum Sepolia

The project's two contracts are deployed on **Ethereum Sepolia** (chain ID **11155111**). The student reports successfully completing the claim, donation, release and dashboard steps on 28 November 2026.

| Detail | Public deployment value |
|---|---|
| Network | Ethereum Sepolia (11155111) |
| AasraToken (AAS) | [0x8009004Ac444f74c210F707b3819DfDda76D6192](https://sepolia.etherscan.io/address/0x8009004Ac444f74c210F707b3819DfDda76D6192) |
| ImpactVault | [0x5922500d559E06C79ef261EAD7B08E4b05D90777](https://sepolia.etherscan.io/address/0x5922500d559E06C79ef261EAD7B08E4b05D90777) |
| Vault deployment block | **12229901** |
| Repository | [Ibrahim245529/ImpactChain-Aasra](https://github.com/Ibrahim245529/ImpactChain-Aasra) |

**Reported Sepolia demonstration:** Claimed **100 AAS**, donated **10 AAS** to **Roshni**, then released **5 AAS** to its designated recipient through the admin panel. Afterward, the user observed **10 AAS total donated, 5 AAS still held, and 5 AAS released**. The `screenshots/` folder contains six captured files for the live website and Etherscan; transaction hashes were not supplied in this README. This is **user-reported test evidence**, not an independent audit of the on-chain transactions.

The public admin/recipient addresses and network information are documented in [deployment.json](deployment.json). No recovery phrases or private keys are stored in this project.

## The five campaigns

| ID | Campaign | Focus | Goal |
|---|---|---|---:|
| 0 | Roshni | Education for All | 200 AAS |
| 1 | Sehat | Healthcare Support | 300 AAS |
| 2 | Rahat | Emergency Relief | 250 AAS |
| 3 | Dastarkhwan | Food for Families | 150 AAS |
| 4 | Meher Paws | Animal Welfare | 100 AAS |

Combined target: **1,000 AAS**. Goals are milestones; the vault accepts donations above goal, and releases do not require reaching a goal.

## Confirmed features

- **Aasra (AAS), ERC-20:** fixed initial supply **100,000 AAS**, 18 decimals, held by the token contract at deployment. No further minting.
- **Once-per-wallet claim:** each wallet can claim **100 AAS once**, until the 100,000 AAS distribution pool is empty. A person may control multiple wallets.
- **Five campaign vaults:** one contract maintains separate accounting for five campaigns and uses `safeTransferFrom` for deposits.
- **Admin release with public explanation:** only the vault owner can send available funds to the *immutable* recipient address assigned during deployment; the reason is included in a public event.
- **No refunds:** donations are final. Testnet tokens have no real-world monetary value.
- **Public transparency:** cumulative donated, currently held, and released amounts; Etherscan links to signed transactions.
- **My Impact:** total donated, wallet balance, causes helped, contributions by cause, transaction history and lifetime donation badges.
- **Three badges:** Aasra Supporter at 10 AAS, Advocate at 30 AAS, Champion at 75 AAS. Badges are UI recognition determined from on-chain donations, not NFTs or additional money.
- **Responsive interface:** forest green, warm cream, gold, and sage with culturally inspired campaign identities.

### The six project-specific contract functions

1. `AasraToken.claimTokens()` — claim 100 AAS once.
2. `ImpactVault.donate(campaignId, amount)` — send approved AAS to the campaign vault.
3. `ImpactVault.releaseFunds(campaignId, amount, explanation)` — owner-only release to that campaign's assigned wallet.
4. `ImpactVault.getCampaignStats(campaignId)` — goal, donated, held, released, recipient.
5. `ImpactVault.getDonorStats(address)` — total donated and number of supported causes.
6. `ImpactVault.getDonorCampaignTotal(address, campaignId)` — total donated by a wallet to one cause.

Additional standard methods (`approve`, `balanceOf`, `owner`, etc.) come from OpenZeppelin, ERC-20, and Solidity public getters. `renounceOwnership()` is disabled deliberately to avoid accidentally locking all unreleased AAS.

## Tech stack

- Solidity **0.8.24+** (use **0.8.24** in Remix)
- OpenZeppelin Contracts **5.4.0** (pinned imports)
- **Remix IDE** for contract compilation and deployment
- **Ethereum Sepolia** testnet (chain ID 11155111)
- **MetaMask** browser extension for transaction signing
- HTML, CSS, vanilla JavaScript + **ethers.js 6.13.4** (CDN)
- Public Sepolia JSON-RPC for read-only data, without wallet connection

## Project layout

```text
ImpactChain/
├── contracts/
│   ├── AasraToken.sol
│   └── ImpactVault.sol
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── logic.js
│   ├── script.js
│   ├── config.js
│   ├── abis/
│   │   ├── AasraToken.json
│   │   └── ImpactVault.json
│   └── assets/
│       ├── roshni.webp, sehat.webp, rahat.webp
│       ├── dastarkhwan.webp, meher-paws.webp
│       ├── hero-hands.webp
│       └── favicon.svg
├── tests/
│   ├── ImpactChainSelfTest.sol
│   └── frontend.test.cjs
├── screenshots/                 # Six user-captured live website/Etherscan screenshots
├── README.md
├── DEPLOYMENT_GUIDE.md
├── DEMO_SCRIPT.md
├── TEST_PLAN.md
└── deployment.json              # Public Sepolia deployment metadata
```

## Quick start: view the website

1. Unzip the project.
2. Open a terminal in the `frontend` directory.
3. Start a simple local server:

   ```bash
   python3 -m http.server 8000
   ```

4. Visit `http://localhost:8000` in Chrome with MetaMask installed.
5. This repository is **already configured for Sepolia**. Connect MetaMask to Sepolia to claim or donate; the public transparency view can read the deployed vault without wallet connection. If you see Preview mode or an RPC error, check `frontend/config.js` and your internet connection.

Do **not** open `index.html` with a `file://` URL: browsers block local `fetch()` calls used for the contract ABI files. The `ethers.js` script and optional web fonts require internet access.

## Connect to the already deployed Sepolia contracts

The frontend is configured in [frontend/config.js](frontend/config.js), using the **real deployed contract addresses** and the vault creation block:

```js
window.IMPACTCHAIN_CONFIG = {
  chainId: 11155111,
  chainName: "Sepolia",
  explorerBaseUrl: "https://sepolia.etherscan.io",
  rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  tokenAddress: "0x8009004ac444f74c210f707b3819dfdda76d6192",
  vaultAddress: "0x5922500d559e06c79ef261ead7b08e4b05d90777",
  vaultDeploymentBlock: 12229901
};
```

There is **no hosted frontend URL** yet; run the website locally as described above. To **redeploy from scratch**, follow [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) and replace all network-specific addresses with the newly created contracts. Do not reuse temporary Remix VM addresses.

The deployment block lets the website request donation and release events from the start of the vault's on-chain history. Some public RPC services limit historical log queries; if the activity ledger fails to load, try another reputable Sepolia RPC provider.

### Typical donor transaction

1. Connect MetaMask on **Sepolia**.
2. Claim 100 AAS, once per wallet; wait for confirmation.
3. Open a campaign and enter a donation (e.g. 25 AAS).
4. Approve the vault to spend **the exact amount** if approval is needed; confirm in MetaMask, wait for its receipt.
5. Confirm `donate()` in MetaMask; wait for receipt.
6. Open **Transparency** and **My Impact** to verify results and transaction link.

### Typical admin release

1. Connect the **same public wallet that deployed `ImpactVault`**.
2. In **Admin**, select a campaign, enter an amount no larger than its vault balance, and provide a meaningful explanation (3–160 UTF-8 bytes).
3. Confirm `releaseFunds()` in MetaMask.
4. Verify **donated remains unchanged**, **held decreases**, **released increases**, and tokens arrive in the campaign's designated wallet.

Always retain sufficient Sepolia ETH to pay gas. Never put a private key or seed phrase in this ZIP, JavaScript, screenshots, GitHub, or submissions.

## Testing

**Frontend helper tests (Node 18+):**

```bash
node --test tests/frontend.test.cjs
```

**Smart contract smoke test (Remix VM):** copy/import `tests/ImpactChainSelfTest.sol` into Remix, compile with 0.8.24, deploy `ImpactChainSelfTest`, then call `runAll()`. It deploys temporary test contracts internally and checks claim restrictions, donation accounting, unauthorized releases, over-releases and recipient payment. The function should return `true`; an assertion failure reverts. If the VM reports insufficient gas, increase the transaction gas limit. **These test results are not represented as completed until you run them in Remix.**

For the complete manual test matrix see **[TEST_PLAN.md](TEST_PLAN.md)**.

## Running the live demonstration

See **[DEMO_SCRIPT.md](DEMO_SCRIPT.md)** for a timed 2–3 minute script. Set up one prepared donor wallet, one prepared admin wallet, five public recipient addresses, a funded and already approved donor balance, and a small amount of Sepolia ETH for each signing wallet. Prepare the evidence screenshots only after real on-chain deployment.

## Submission checklist

- [x] Both contracts compiled; core claim/donate/release flow manually tested in Remix VM (student-reported)
- [x] AasraToken and ImpactVault deployed to **Sepolia** (student-reported; addresses above)
- [x] `frontend/config.js` contains the deployed token/vault addresses and block **12229901**
- [x] Five recipient public addresses and admin address recorded in `deployment.json`
- [x] Claim **100 AAS**, donate **10 AAS** to Roshni, and release **5 AAS**; transparency amounts checked (student-reported)
- [x] Six files uploaded under `screenshots/` with live demo/Etherscan filenames (image content not independently reviewed)
- [x] Public GitHub repository and `deployment.json` supplied
- [ ] Add exact Sepolia transaction hashes to `TEST_PLAN.md` for a fully reproducible audit trail
- [ ] Run any remaining negative test cases you want to claim as completed
- [ ] Verify the downloaded ZIP contains the latest files, then **submit it in Google Classroom by 29 November 2026, 23:59 PKT**
- [ ] Rehearse the 2–3 minute live presentation

## Security and limitations

This is an **educational prototype**, not audited, and must not be used to custody real or valuable assets. Public Ethereum addresses and events are visible to anyone. Donation badges do not create proof of a real charity. ERC-20 transfers sent **directly** to the vault address do not count as campaign donations; users must call `donate()`. Unsolicited token transfers can therefore make the token contract's physical balance greater than the sum of tracked campaign balances. The UI reports only donations accounted for by its contract logic. The selected admin has centralized release control; recipient addresses are fixed at deployment, and the admin cannot redirect releases from the website.

## Verified documentation references

- [Remix: importing libraries](https://remix-ide.readthedocs.io/en/latest/import.html)
- [Remix: Deploy & Run](https://remix-ide.readthedocs.io/en/latest/run.html)
- [OpenZeppelin ERC-20](https://docs.openzeppelin.com/contracts/5.x/api/token/erc20)
- [Ethereum: testnets](https://ethereum.org/en/developers/docs/networks/)
- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [ethers.js v6](https://docs.ethers.org/v6/)
