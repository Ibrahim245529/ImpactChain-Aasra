# ImpactChain — 2 minute 45 second live demo script

**Goal:** show a real on-chain donation, a real admin release, and clear transparency without racing through the entire application. Speak naturally; this is a guide, not text you must memorize.

## Prep before the presentation

- Deploy both contracts to Sepolia and configure `frontend/config.js` with **real addresses and the vault deployment block**.
- Have the website running with a local server and a reliable connection.
- Prepare a donor wallet that **already claimed 100 AAS** and **already approved the vault for the donation amount**; it needs additional Sepolia ETH for gas.
- Prepare the separate **admin wallet** that deployed the vault, also with Sepolia ETH.
- Ensure the chosen campaign already holds some AAS so the admin release can succeed even if the new donation is delayed.
- Open an Etherscan tab for the vault contract. Have a brief backup video ready in case testnet confirmations are slow.
- Avoid switching mainnet accounts or exposing wallet seed phrases. Never use real ETH for charitable contributions here.

## 00:00–00:20 | Introduce

> “This is ImpactChain, a blockchain-based donation demonstration powered by our Aasra token. Donors can support five causes, and anyone can verify when tokens enter a vault and when an authorized admin releases them.”

Point to the homepage tagline, theme, and campaign menu.

## 00:20–00:40 | Five campaigns

> “I chose five Pakistan-inspired campaign identities: Roshni for education, Sehat for healthcare, Rahat for emergency relief, Dastarkhwan for food support, and Meher Paws for animal welfare. Each has its own goal and vault balance.”

Open Roshni.

## 00:40–01:15 | Live donation

> “Here is the donor wallet with AAS tokens claimed previously. I’m donating 25 AAS to Roshni. My wallet signs the transaction, so the frontend can't alter the blockchain without my consent.”

Submit the already-approved 25 AAS donation and wait for confirmation. If approval is required unexpectedly, show it briefly and continue.

## 01:15–01:35 | My Impact

> “The dashboard now shows my lifetime donation total, remaining wallet balance, supported causes, and recognition badges. I don't receive money for badges; they only recognize my donations.”

Show the Aasra Supporter or other appropriate badge. Avoid quoting exact balances until the live chain confirms them.

## 01:35–02:15 | Admin-only release

> “Contributions stay in the vault. Only the contract owner can release funds to the campaign's preassigned recipient, and every release needs a public explanation.”

Switch to the prepared admin wallet. Open Admin and release a modest portion of available Roshni AAS. Read out the public explanation.

## 02:15–02:45 | Blockchain proof

> “After release, total donated stays the same, while tokens held go down and released tokens go up. This movement is independently visible on Sepolia Etherscan.”

Show the new ledger event and Etherscan transaction. End with:

> “ImpactChain demonstrates transparent token flows. It cannot, by itself, prove whether a real-world charity spent the funds as promised.”

## Likely viva questions and short answers

**Q: Why use blockchain at all?**  
A: Because the donation and release history is publicly verifiable without relying entirely on the website's database.

**Q: What is ERC-20?**  
A: A standard interface for fungible tokens; every AAS has the same value and behavior as another AAS.

**Q: Why two contracts?**  
A: One contract manages token balances and one-time claims; the other manages donation accounting and authorized releases. It is easier to reason about and test.

**Q: What does `approve()` do?**  
A: It authorizes the vault contract to spend a specified amount of the donor's AAS. The later `donate()` call moves them into the vault.

**Q: What prevents unauthorized releases?**  
A: `onlyOwner` in the Solidity vault contract. It is verified by the blockchain, not merely hidden in the frontend.

**Q: Can someone claim more than 100 AAS?**  
A: Not from the same wallet address: `hasClaimed[address]` blocks second claims. A person could create multiple addresses, so this is a wallet-level restriction, not proof of unique identity.

**Q: Can a donor get a refund?**  
A: No, the approved design uses final donations with no refund path. This is disclosed to users.

**Q: Do badges pay extra cryptocurrency?**  
A: No. Badges are UI recognition, calculated from lifetime AAS donations stored on-chain.

**Q: Can users verify the charity spent its funds?**  
A: They can verify token transfers to the designated wallet; spending or real-world delivery requires separate evidence outside the blockchain.
