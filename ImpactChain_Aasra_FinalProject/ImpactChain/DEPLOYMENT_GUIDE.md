# ImpactChain — Beginner Deployment Guide (Remix + Sepolia)

**Do these steps in order.** Nothing has been deployed for you yet. All addresses and wallet signatures must be created by you using MetaMask.

## Before starting

You need:

- Chrome or Brave, the **MetaMask** wallet extension, and an internet connection.
- An Ethereum **Sepolia** testnet account with **Sepolia ETH** for gas. This is not real ETH; obtain it from a reputable Sepolia faucet. Some faucets require an eligible account. **Never enter your recovery phrase into a faucet.**
- Access to [Remix IDE](https://remix.ethereum.org/).
- Six public wallet addresses: one **admin** address (your MetaMask deployer address) and **five campaign recipients**. For a classroom demo, separate MetaMask test accounts are fine; they do not need private keys or ETH just to receive AAS. You may use one recipient address for multiple campaigns if necessary, but unique recipients are clearer.

**Network:** Ethereum Sepolia, **chain ID `11155111`** (`0xaa36a7` in hexadecimal). Confirm this network in MetaMask before deploying.

## Step 1 — Compile AasraToken.sol

1. Go to `https://remix.ethereum.org/`.
2. Under **File Explorer**, make a new workspace or folder called `ImpactChain`.
3. Create `contracts/AasraToken.sol`; paste the exact contents from this project.
4. Click **Solidity Compiler** on the left.
5. Select compiler **0.8.24**, or a compatible 0.8.24+ compiler in the `^0.8.24` range; select 0.8.24 for predictable reproduction.
6. Press **Compile AasraToken.sol**. Remix automatically fetches the pinned official OpenZeppelin **5.4.0** ERC-20 import from npm. Wait for the download and compilation.
7. Verify there are **no Solidity compiler errors**. Ignore ordinary warnings only after reviewing them.

**Beginner note:** Solidity is the language that runs on Ethereum. An ERC-20 contract is the rulebook for your AAS token. This token starts with exactly **100,000 AAS** and has no mint function after deployment.

## Step 2 — Test locally in Remix VM (recommended)

1. In **Deploy & Run Transactions**, pick an environment named **Remix VM**.
2. Select **AasraToken** from the contract dropdown and click **Deploy**.
3. Expand the deployed instance. Confirm `totalSupply` equals `100000000000000000000000` (100,000 × 10^18 base units).
4. Click `claimTokens` using the first VM account. Verify `balanceOf(account)` equals `100000000000000000000` (100 AAS).
5. Click `claimTokens` again from that same account; it **must revert**.
6. Change to a second VM account and successfully call `claimTokens` once.
7. For an extended suite, copy `tests/ImpactChainSelfTest.sol` into Remix, compile, deploy **ImpactChainSelfTest** in Remix VM, and call `runAll()`. It should return `true` if all assertions pass. This costs only simulated VM gas.

**Do not submit Remix VM addresses.** They disappear when you reset the simulated chain.

## Step 3 — Deploy the real AAS token to Sepolia

1. Set MetaMask to **Ethereum Sepolia**, with enough Sepolia ETH for contract deployment.
2. In Remix's **Deploy & Run Transactions**, select **Browser Extension** / **Injected Provider – MetaMask** (the label depends on your Remix version).
3. Confirm the active account matches your intended **admin wallet** and the network is **Sepolia**.
4. Select **AasraToken** and click **Deploy** (no constructor arguments).
5. Approve the deployment in MetaMask. Wait for confirmed receipt in Remix.
6. Copy the deployed **AasraToken contract address**; open it at `https://sepolia.etherscan.io/address/YOUR_TOKEN_ADDRESS` to verify it exists.
7. Store this **public** address in `deployment.json` under `tokenAddress`.

**Do not paste any private key or secret recovery phrase anywhere in this project.**

## Step 4 — Compile ImpactVault.sol

1. Create `contracts/ImpactVault.sol` in the **same Remix workspace**; paste its source.
2. Compile with **0.8.24**, keeping the OpenZeppelin 5.4.0 imports unchanged.
3. Prepare your **five public recipient addresses** in this exact order:

   | Index | Campaign | Address needed |
   |---:|---|---|
   | 0 | Roshni | `0x...` from your test recipient wallet |
   | 1 | Sehat | `0x...` from your test recipient wallet |
   | 2 | Rahat | `0x...` from your test recipient wallet |
   | 3 | Dastarkhwan | `0x...` from your test recipient wallet |
   | 4 | Meher Paws | `0x...` from your test recipient wallet |

4. **Double-check each address. Recipient addresses are immutable.** You cannot change them after deploying the vault, and tokens released to a wrong address cannot be recovered using this contract.

## Step 5 — Deploy ImpactVault to Sepolia

1. Keep the **same admin wallet** connected in MetaMask and choose **Browser Extension / Injected Provider** in Remix.
2. In **Deploy & Run Transactions**, select **ImpactVault**.
3. Enter its two constructor parameters:

   **`token_`:** the actual AasraToken Sepolia address from Step 3, e.g. `0x...` (not the symbol AAS).

   **`recipients`:** JSON-style array of five quoted public addresses, in the exact order above, such as:

   ```text
   ["0xYOUR_ROSHNI_ADDRESS","0xYOUR_SEHAT_ADDRESS","0xYOUR_RAHAT_ADDRESS","0xYOUR_DASTARKHWAN_ADDRESS","0xYOUR_MEHER_PAWS_ADDRESS"]
   ```

4. Press **Deploy**, confirm the transaction, and wait for the Sepolia receipt.
5. Copy the **ImpactVault contract address**. Record its **deployment block number** from the contract creation transaction shown in Sepolia Etherscan.
6. In the deployed vault contract, call `owner()`; it should display the public admin wallet. Call `token()`; it must match your deployed AasraToken address.
7. Call `getCampaignStats(0)` through `getCampaignStats(4)`; each should show the correct goal and assigned recipient wallet.

**Important:** Deploying the vault does **not** transfer the reserved AAS tokens to it. Donations use `approve()` + `donate()` and move AAS into the vault later.

## Step 6 — Configure the frontend

Open `frontend/config.js`, and set:

```js
window.IMPACTCHAIN_CONFIG = {
  chainId: 11155111,
  chainName: "Sepolia",
  explorerBaseUrl: "https://sepolia.etherscan.io",
  rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  tokenAddress: "0xYOUR_REAL_DEPLOYED_TOKEN_ADDRESS",
  vaultAddress: "0xYOUR_REAL_DEPLOYED_VAULT_ADDRESS",
  vaultDeploymentBlock: YOUR_REAL_VAULT_CREATION_BLOCK_NUMBER
};
```

Example `vaultDeploymentBlock` in this snippet is deliberately **not supplied** because it must be the actual block number of *your* vault deployment. You can change `rpcUrl` to another reputable Ethereum Sepolia RPC if the default endpoint has rate limits or connection problems.

Update the public information in `deployment.json` as well (never include secrets). Keep the `.json` file syntactically valid.

## Step 7 — Run the website locally

In a terminal, navigate to the `frontend` folder and run:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`. You should no longer see the **Preview mode** banner. If it says the RPC is unavailable, check your network connection and configured addresses; you can also try connecting MetaMask as a fallback for reads.

The website uses a **read-only public RPC** to show current totals even when the visitor has not connected a wallet. A wallet must be connected to claim, approve, donate, or release tokens.

## Step 8 — Make a test donation (two wallets)

**Donor wallet:** Use a second MetaMask account from the admin wallet if possible. Ensure it has some Sepolia ETH for gas.

1. Connect the donor wallet to the website on Sepolia.
2. Click **Claim 100 AAS** and approve MetaMask; wait until it confirms.
3. Browse **Roshni** → **View cause**.
4. Choose **25 AAS** → **Donate**.
5. If first donation, accept the `approve()` transaction (this allows exactly 25 AAS to be spent by the vault); wait for confirmation. Then accept the `donate()` transaction.
6. The Roshni campaign should read **25 AAS donated**, **25 AAS held**, **0 AAS released** (assuming no earlier Roshni transactions).
7. Visit **My Impact** and verify the donor now has **75 AAS balance**, **25 AAS donated**, and the **Aasra Supporter** badge.
8. Click the transaction link to inspect it on Sepolia Etherscan.

**Admin wallet:** Switch MetaMask back to the wallet that deployed ImpactVault.

1. Open **Admin**. The release form is visible only with the owner wallet, but the real contract enforces access control regardless of the UI.
2. Select **Roshni**, amount **10 AAS**, and explanation `Learning materials allocation`.
3. Confirm the MetaMask transaction and wait for receipt.
4. Roshni should now show **25 donated**, **15 held**, **10 released**.
5. The designated Roshni recipient wallet should have received 10 AAS (assuming it had zero before).
6. Inspect the `FundsReleased` event on Etherscan. Its explanation is a public declaration, **not proof that goods were actually bought**.

## Step 9 — Prepare submission artifacts

- Capture genuine screenshots of the **live** website, campaign details, My Impact, transparency ledger, Remix contracts, and Sepolia Etherscan transactions. Put them in `screenshots/`, replacing preview images if necessary.
- Create a GitHub repository named `ImpactChain-Aasra` (or your own preferred name). Upload the project folder *without keys or secrets*.
- Put your actual **public** GitHub URL, token contract address, vault contract address and deployment block in `deployment.json`.
- Include a short screen recording as backup for the live demo, but do not pass it off as a live transaction.
- ZIP the completed `ImpactChain` folder and submit it alongside the requested GitHub link and Sepolia contract address in Google Classroom.

## Common troubleshooting

| Problem | Check |
|---|---|
| Compile error on OpenZeppelin imports | Internet connection, correct Remix version, Solidity compiler 0.8.24+, pinned `@openzeppelin/contracts@5.4.0` imports |
| Wallet shows wrong network | Select Sepolia (chain 11155111); use the Connect button to request a network switch |
| Claim rejected | Wallet claimed already, or claim reserve exhausted |
| Donate rejected | Insufficient AAS, insufficient gas, unconfirmed token approval, or cancelled MetaMask action |
| Admin says restricted | The connected address is not the vault owner, or it is on the wrong network |
| No ledger history but totals exist | Set correct `vaultDeploymentBlock` and use an RPC supporting historical logs |
| Site fails when opened as file | Run `python3 -m http.server 8000` and use `http://localhost:8000` |
| `ethers` didn't load | Internet/CDN access required; refresh or use a working connection |

For the demo's recommended order and timing, see `DEMO_SCRIPT.md`.
