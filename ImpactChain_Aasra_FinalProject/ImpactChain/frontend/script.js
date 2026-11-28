/*
 * ImpactChain frontend — vanilla JS + ethers v6.
 * Read-only statistics work without MetaMask once the Sepolia RPC is reachable.
 * Wallet signatures are required only for claims, donations and admin releases.
 * No transaction is considered successful until its receipt confirms.
 */
(() => {
  "use strict";

  const CFG = window.IMPACTCHAIN_CONFIG || {};
  const L = window.ImpactChainLogic;
  const ethers = window.ethers;
  const E18 = 10n ** 18n;
  const CHAIN_ID = 11155111;

  const CAMPAIGNS = [
    { id: 0, name: "Roshni", subtitle: "Education for All", tag: "Education", icon: "ic-book", image: "roshni.webp", goal: 200, description: "Help open doors to learning through books, school supplies, and educational opportunities." },
    { id: 1, name: "Sehat", subtitle: "Healthcare Support", tag: "Healthcare", icon: "ic-medical", image: "sehat.webp", goal: 300, description: "Support better access to essential treatment, medicine, and compassionate healthcare." },
    { id: 2, name: "Rahat", subtitle: "Emergency Relief", tag: "Emergency relief", icon: "ic-globe", image: "rahat.webp", goal: 250, description: "Help communities recover by supporting emergency-response and recovery initiatives." },
    { id: 3, name: "Dastarkhwan", subtitle: "Food for Families", tag: "Food support", icon: "ic-food", image: "dastarkhwan.webp", goal: 150, description: "Extend a helping hand through food packages and shared meals for families in need." },
    { id: 4, name: "Meher Paws", subtitle: "Animal Welfare", tag: "Animal welfare", icon: "ic-paw", image: "meher-paws.webp", goal: 100, description: "Promote compassion through animal rescue, safe shelter, and veterinary care." }
  ];

  const $ = id => document.getElementById(id);
  const state = {
    configured: false,
    publicReady: false,
    publicProvider: null,
    walletProvider: null,
    signer: null,
    account: null,
    walletChainId: null,
    vault: null,
    token: null,
    vaultAbi: null,
    tokenAbi: null,
    vaultOwner: null,
    stats: Array(5).fill(null),
    user: null,
    events: [],
    historyComplete: false,
    modalId: 0,
    busy: false,
    refreshing: false,
    claimReserve: 0n
  };

  const isOnSepolia = () => state.walletChainId === CHAIN_ID;
  const explorerAddress = a => `${String(CFG.explorerBaseUrl || "https://sepolia.etherscan.io").replace(/\/$/, "")}/address/${a}`;
  const explorerTx = a => `${String(CFG.explorerBaseUrl || "https://sepolia.etherscan.io").replace(/\/$/, "")}/tx/${a}`;
  const onChain = value => Number(ethers.formatUnits(value, 18));
  const formatAas = value => Number(value).toLocaleString("en-US", { maximumFractionDigits: 4 });
  const walletLabel = () => state.account ? L.shortAddress(state.account) : "Wallet not connected";
  const ico = name => `<svg class="ico" aria-hidden="true"><use href="#${name}"/></svg>`;

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = String(value);
  }

  function toast(message, kind = "info", tx = null) {
    const root = $("toastRoot");
    const item = document.createElement("div");
    item.className = `toast ${kind}`;
    const content = document.createElement("div");
    content.className = "toast-flex";
    const body = document.createElement("span");
    body.textContent = message;
    if (tx) {
      const link = document.createElement("a");
      link.href = explorerTx(tx);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = " View transaction";
      body.append(link);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Dismiss notification");
    close.addEventListener("click", () => item.remove());
    content.append(body, close);
    item.append(content);
    root.prepend(item);
    while (root.children.length > 3) root.lastElementChild.remove();
    setTimeout(() => item.remove(), tx ? 14000 : 8000);
  }

  function friendlyError(error) {
    const code = error?.code || error?.info?.error?.code;
    if (code === 4001 || code === "ACTION_REJECTED") return "You cancelled the transaction in your wallet.";
    const message = String(error?.shortMessage || error?.reason || error?.info?.error?.message || error?.message || "Unknown error");
    const match = message.match(/(?:execution reverted: |reverted with reason string ')([^'\n]+)/i);
    if (match) return match[1].slice(0, 200);
    if (/insufficient funds/i.test(message)) return "Not enough Sepolia ETH to pay gas fees.";
    if (/user rejected/i.test(message)) return "You cancelled the transaction in MetaMask.";
    return message.slice(0, 240);
  }

  function validateConfiguration() {
    return Boolean(ethers &&
      Number(CFG.chainId) === CHAIN_ID &&
      ethers.isAddress(CFG.tokenAddress || "") &&
      ethers.isAddress(CFG.vaultAddress || "") &&
      CFG.tokenAddress.toLowerCase() !== CFG.vaultAddress.toLowerCase());
  }

  function emptyBox(title, detail) {
    return `<div class="empty-state"><span>◌</span><strong>${L.escapeHtml(title)}</strong><small>${L.escapeHtml(detail)}</small></div>`;
  }

  function renderCampaigns() {
    $("campaignGrid").innerHTML = CAMPAIGNS.map(c => {
      const info = state.stats[c.id];
      const donated = info ? onChain(info.donated) : null;
      const goal = info ? onChain(info.goal) : c.goal;
      const percent = info ? L.goalProgress(donated, goal) : 0;
      return `<article class="cause-card"><div class="cause-image"><img src="assets/${c.image}" alt="Illustrative image for ${L.escapeHtml(c.subtitle)}" loading="lazy" /><span class="cause-category">${ico(c.icon)} ${L.escapeHtml(c.tag)}</span></div><div class="cause-content"><h3>${L.escapeHtml(c.name)} <span style="color:#a1b2a5">—</span> ${L.escapeHtml(c.subtitle)}</h3><p class="cause-subtitle">${L.escapeHtml(c.description)}</p><div class="cause-progress-numbers"><strong>${donated === null ? "Awaiting deployment" : formatAas(donated) + " AAS raised"}</strong><span>Goal ${formatAas(goal)} AAS</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent.toFixed(3)}%"></div></div><div class="cause-foot"><span>${donated === null ? "Demo preview" : formatAas(goal > 0 ? donated / goal * 100 : 0) + "% of goal"}</span><button type="button" data-campaign="${c.id}">View cause ${ico("ic-arrow")}</button></div></div></article>`;
    }).join("");
    document.querySelectorAll("[data-campaign]").forEach(btn => btn.addEventListener("click", () => openModal(Number(btn.dataset.campaign))));
    if ($("donationDialog").open) renderModal();
  }

  function showStatus() {
    $("previewBanner").hidden = state.configured;
    const networkTag = $("networkTag");
    networkTag.classList.toggle("wrong", Boolean(state.account && !isOnSepolia()));
    setText("networkLabel", state.account && !isOnSepolia() ? "Wrong network" : "Sepolia");
    setText("connectLabel", state.account ? walletLabel() : "Connect wallet");
    setText("dashboardWallet", walletLabel());
    $("vaultExplorerLink").href = state.configured ? explorerAddress(CFG.vaultAddress) : (CFG.explorerBaseUrl || "https://sepolia.etherscan.io");
  }

  function renderGlobalStats() {
    if (!state.publicReady || state.stats.some(x => !x)) {
      ["totalDonated", "totalHeld", "totalReleased"].forEach(id => setText(id, "—"));
      return;
    }
    const sum = key => state.stats.reduce((s, c) => s + c[key], 0n);
    setText("totalDonated", `${formatAas(onChain(sum("donated")))} AAS`);
    setText("totalHeld", `${formatAas(onChain(sum("held")))} AAS`);
    setText("totalReleased", `${formatAas(onChain(sum("released")))} AAS`);
  }

  function renderEvents() {
    const filter = $("activityFilter").value;
    if (!state.historyComplete) {
      $("activityList").innerHTML = emptyBox("Ledger history not loaded", state.configured ? "Check the RPC connection and set vaultDeploymentBlock in config.js." : "Deploy the contracts to see real blockchain events.");
      return;
    }
    const events = state.events.filter(e => filter === "all" || e.type === filter).slice(0, 12);
    if (!events.length) {
      $("activityList").innerHTML = emptyBox("No transactions yet", "The first donation or authorized release will appear here.");
      return;
    }
    $("activityList").innerHTML = events.map(e => {
      const c = CAMPAIGNS[e.id];
      const name = L.escapeHtml(c?.name || `Campaign ${e.id}`);
      const donor = e.type === "donate" ? `From ${L.shortAddress(e.actor)}` : `To ${L.shortAddress(e.actor)} · ${L.escapeHtml(e.explanation)}`;
      return `<div class="event-row"><span class="event-badge ${e.type === "donate" ? "in" : "out"}">${e.type === "donate" ? "↙" : "↗"}</span><div class="event-info"><strong>${e.type === "donate" ? "Donation" : "Funds released"} · ${name}</strong><small>${donor} · Block #${e.block}</small></div><div class="event-amount"><strong>${e.type === "donate" ? "+" : "−"}${formatAas(onChain(e.amount))} AAS</strong><a href="${explorerTx(e.hash)}" target="_blank" rel="noopener noreferrer">View transaction ↗</a></div></div>`;
    }).join("");
  }

  function renderUser() {
    const u = state.user;
    setText("myTotal", u ? `${formatAas(onChain(u.donated))} AAS` : "—");
    setText("myBalance", u ? `${formatAas(onChain(u.balance))} AAS` : "—");
    setText("myCauses", u ? u.causes : "—");
    const badge = u ? L.badgeForAmount(onChain(u.donated)) : null;
    setText("badgeTitle", badge ? badge.name : "Your impact starts here");
    setText("badgeDescription", badge ? badge.subtitle : "Connect your wallet to see your donor badge.");
    $("badgeProgress").style.width = `${badge ? badge.progress : 0}%`;
    setText("badgeMedal", badge ? ["✦", "♥", "★", "♛"][badge.tier] : "✦");
    if (!u) {
      $("myCauseList").innerHTML = '<div class="mini-empty">Connect a Sepolia wallet to see your supported causes.</div>';
      $("donorHistory").innerHTML = '<div class="mini-empty">Verified donations will appear after your wallet is connected.</div>';
    } else {
      const supported = u.byCause.map((v, id) => ({ v, id })).filter(x => x.v > 0n);
      $("myCauseList").innerHTML = supported.length ? supported.map(({v,id}) => `<div class="my-cause-item"><span>${L.escapeHtml(CAMPAIGNS[id].name)} · ${L.escapeHtml(CAMPAIGNS[id].subtitle)}</span><strong>${formatAas(onChain(v))} AAS</strong></div>`).join("") : '<div class="mini-empty">No donations yet. Choose your first cause above.</div>';
      if (!state.historyComplete) {
        $("donorHistory").innerHTML = '<div class="mini-empty">Verified event history is unavailable. Check the configured deployment block and RPC.</div>';
      } else {
        const donations = state.events.filter(e => e.type === "donate" && e.actor.toLowerCase() === state.account.toLowerCase()).slice(0, 8);
        $("donorHistory").innerHTML = donations.length ? donations.map(e => `<div class="mini-history-line"><span>${L.escapeHtml(CAMPAIGNS[e.id].name)} · ${formatAas(onChain(e.amount))} AAS</span><a href="${explorerTx(e.hash)}" target="_blank" rel="noopener noreferrer">Block #${e.block} ↗</a></div>`).join("") : '<div class="mini-empty">No donation events recorded for this wallet.</div>';
      }
    }
  }

  function renderClaim() {
    const el = $("claimButton");
    const u = state.user;
    el.disabled = state.busy || !state.configured || (Boolean(u?.claimed)) || (state.publicReady && state.claimReserve < 100n * E18);
    if (!state.configured) {
      el.textContent = "Deploy to enable claims";
      setText("claimStatus", "Deploy AasraToken and ImpactVault to unlock live claims.");
    } else if (!state.account) {
      el.textContent = "Connect to claim 100 AAS →";
      setText("claimStatus", "Connect MetaMask to check your claim eligibility.");
    } else if (!isOnSepolia()) {
      el.textContent = "Switch to Sepolia →";
      setText("claimStatus", "Switch networks to interact with the Aasra token.");
    } else if (u?.claimed) {
      el.textContent = "100 AAS claimed ✓";
      setText("claimStatus", "This wallet has already used its one-time claim.");
    } else if (state.publicReady && state.claimReserve < 100n * E18) {
      el.textContent = "Claim pool empty";
      setText("claimStatus", "All available claim allocations have been distributed.");
    } else {
      el.textContent = "Claim 100 AAS →";
      setText("claimStatus", "Eligible wallet. One-time claim requires Sepolia gas.");
    }
    if (state.busy) el.textContent = "Confirming transaction…";
  }

  function renderAdmin() {
    const isAdmin = Boolean(state.account && isOnSepolia() && state.vaultOwner && state.account.toLowerCase() === state.vaultOwner.toLowerCase());
    $("adminLocked").hidden = isAdmin;
    $("adminForm").hidden = !isAdmin;
    if (isAdmin) updateReleaseSummary();
  }

  function updateReleaseSummary() {
    const id = Number($("releaseCampaign").value);
    const s = state.stats[id];
    setText("releaseBalance", `Vault balance: ${s ? formatAas(onChain(s.held)) : "—"} AAS`);
    setText("releaseRecipient", `Assigned recipient: ${s ? s.recipient : "—"}`);
  }

  function renderAll() {
    showStatus();
    renderCampaigns();
    renderGlobalStats();
    renderEvents();
    renderUser();
    renderClaim();
    renderAdmin();
  }

  async function getAbis() {
    if (state.vaultAbi && state.tokenAbi) return;
    const [tokenResponse, vaultResponse] = await Promise.all([fetch("abis/AasraToken.json"), fetch("abis/ImpactVault.json")]);
    if (!tokenResponse.ok || !vaultResponse.ok) throw new Error("Unable to load contract ABIs. Open the site through an HTTP local server.");
    [state.tokenAbi, state.vaultAbi] = await Promise.all([tokenResponse.json(), vaultResponse.json()]);
  }

  async function initializeReadContracts(provider) {
    await getAbis();
    const [tokenCode, vaultCode] = await Promise.all([provider.getCode(CFG.tokenAddress), provider.getCode(CFG.vaultAddress)]);
    if (tokenCode === "0x" || vaultCode === "0x") throw new Error("No contracts found at those Sepolia addresses. Check config.js and your deployment network.");
    const token = new ethers.Contract(CFG.tokenAddress, state.tokenAbi, provider);
    const vault = new ethers.Contract(CFG.vaultAddress, state.vaultAbi, provider);
    const [actualToken, owner] = await Promise.all([vault.token(), vault.owner()]);
    if (actualToken.toLowerCase() !== CFG.tokenAddress.toLowerCase()) throw new Error("Vault token address does not match the AAS token in config.js.");
    state.publicProvider = provider;
    state.token = token;
    state.vault = vault;
    state.vaultOwner = owner;
    state.publicReady = true;
  }

  async function loadEvents() {
    state.historyComplete = false;
    state.events = [];
    const from = Number(CFG.vaultDeploymentBlock);
    if (!Number.isSafeInteger(from) || from <= 0) {
      setText("ledgerSource", "Set deployment block for complete history");
      return;
    }
    const provider = state.publicProvider;
    const latestBlock = await provider.getBlockNumber();
    if (from > latestBlock) throw new Error("vaultDeploymentBlock is after the current block. Check config.js.");
    const topics = [ethers.id("Donated(address,uint8,uint256)"), ethers.id("FundsReleased(uint8,address,uint256,string)")];
    const iface = state.vault.interface;
    const history = [];
    const CHUNK = 5_000;
    for (let start = from; start <= latestBlock; start += CHUNK) {
      const end = Math.min(start + CHUNK - 1, latestBlock);
      const logs = await provider.getLogs({ address: CFG.vaultAddress, fromBlock: start, toBlock: end, topics: [topics] });
      for (const log of logs) {
        const parsed = iface.parseLog(log);
        if (!parsed) continue;
        if (parsed.name === "Donated") {
          history.push({ type: "donate", id: Number(parsed.args.campaignId), amount: parsed.args.amount, actor: parsed.args.donor, hash: log.transactionHash, block: log.blockNumber, index: log.index });
        } else if (parsed.name === "FundsReleased") {
          history.push({ type: "release", id: Number(parsed.args.campaignId), amount: parsed.args.amount, actor: parsed.args.recipient, explanation: parsed.args.explanation, hash: log.transactionHash, block: log.blockNumber, index: log.index });
        }
      }
    }
    state.events = history.sort((a, b) => b.block - a.block || b.index - a.index);
    state.historyComplete = true;
    setText("ledgerSource", `All events since block ${from.toLocaleString("en-US")}`);
  }

  async function loadPublicData() {
    if (!state.publicReady) return;
    const [stats, reserve] = await Promise.all([
      Promise.all(CAMPAIGNS.map(c => state.vault.getCampaignStats(c.id))),
      state.token.balanceOf(CFG.tokenAddress)
    ]);
    state.stats = stats.map(s => ({ goal: s.goal, donated: s.donated, held: s.held, released: s.released, recipient: s.recipient }));
    state.claimReserve = reserve;
    try {
      await loadEvents();
    } catch (error) {
      state.historyComplete = false;
      console.warn("Could not read the complete event history:", error);
      setText("ledgerSource", "History unavailable — check RPC / deployment block");
    }
  }

  async function loadUserData() {
    state.user = null;
    if (!state.account || !isOnSepolia() || !state.publicReady) { renderAll(); return; }
    const account = state.account;
    const [stats, balance, claimed, byCause] = await Promise.all([
      state.vault.getDonorStats(account),
      state.token.balanceOf(account),
      state.token.hasClaimed(account),
      Promise.all(CAMPAIGNS.map(c => state.vault.getDonorCampaignTotal(account, c.id)))
    ]);
    // If the wallet changed while the reads were pending, ignore stale data.
    if (state.account?.toLowerCase() !== account.toLowerCase()) return;
    state.user = { donated: stats.donated, causes: Number(stats.supportedCauses), balance, claimed, byCause };
    renderAll();
  }

  async function refreshAll() {
    if (state.refreshing || !state.configured) return;
    state.refreshing = true;
    $("refreshButton").disabled = true;
    try {
      await loadPublicData();
      await loadUserData();
      $("rpcBanner").hidden = true;
    } catch (error) {
      $("rpcBanner").hidden = false;
      setText("rpcErrorMessage", `Blockchain refresh failed: ${friendlyError(error)}. Check your RPC URL.`);
      console.warn(error);
    } finally {
      state.refreshing = false;
      $("refreshButton").disabled = false;
      renderAll();
    }
  }

  async function initBlockchain() {
    state.configured = validateConfiguration();
    if (!state.configured) {
      if (CFG.tokenAddress || CFG.vaultAddress) {
        $("rpcBanner").hidden = false;
        setText("rpcErrorMessage", "Contract configuration is incomplete or invalid. Review frontend/config.js.");
      }
      return;
    }
    try {
      const publicProvider = new ethers.JsonRpcProvider(CFG.rpcUrl, { chainId: CHAIN_ID, name: "sepolia" }, { staticNetwork: true });
      await initializeReadContracts(publicProvider);
      await refreshAll();
    } catch (error) {
      console.warn("Public RPC could not initialize:", error);
      $("rpcBanner").hidden = false;
      setText("rpcErrorMessage", `Sepolia read connection unavailable: ${friendlyError(error)}. Connect MetaMask as a fallback or try a different RPC in config.js.`);
    }
  }

  async function syncWallet(silent = true) {
    if (!window.ethereum || !ethers) return;
    try {
      const accounts = await window.ethereum.request({ method: silent ? "eth_accounts" : "eth_requestAccounts" });
      if (!accounts?.length) {
        state.account = null;
        state.walletChainId = null;
        state.signer = null;
        state.user = null;
        renderAll();
        return;
      }
      state.walletProvider = new ethers.BrowserProvider(window.ethereum, "any");
      const net = await state.walletProvider.getNetwork();
      state.walletChainId = Number(net.chainId);
      state.account = ethers.getAddress(accounts[0]);
      state.signer = await state.walletProvider.getSigner();
      if (state.configured && isOnSepolia()) {
        // A wallet RPC may work even if the public, read-only RPC is offline.
        if (!state.publicReady) {
          try {
            await initializeReadContracts(state.walletProvider);
            await refreshAll();
            $("rpcBanner").hidden = true;
          } catch (error) {
            console.warn("Wallet RPC fallback failed:", error);
          }
        } else {
          await loadUserData();
        }
      } else {
        state.user = null;
      }
      renderAll();
    } catch (error) {
      if (!silent) toast(friendlyError(error), "error");
    }
  }

  async function connectWallet() {
    if (!window.ethereum) {
      toast("Install MetaMask (or open this page in a Web3 browser) to use ImpactChain.", "error");
      return false;
    }
    if (!ethers) {
      toast("The ethers.js library did not load. Check your internet connection and reload.", "error");
      return false;
    }
    await syncWallet(false);
    return Boolean(state.account);
  }

  async function ensureWalletReady() {
    if (!state.configured) { toast("Deploy the two contracts and fill in config.js before making live transactions.", "error"); return false; }
    if (!state.account && !(await connectWallet())) return false;
    if (!isOnSepolia()) {
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xaa36a7" }] });
      } catch (error) {
        if (error?.code === 4902) {
          try {
            await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0xaa36a7", chainName: "Sepolia", nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 }, rpcUrls: [CFG.rpcUrl], blockExplorerUrls: [CFG.explorerBaseUrl] }] });
          } catch (addError) { toast(friendlyError(addError), "error"); return false; }
        } else { toast(friendlyError(error), "error"); return false; }
      }
      await syncWallet(true);
    }
    if (!isOnSepolia() || !state.signer) { toast("Please switch your wallet to Ethereum Sepolia.", "error"); return false; }
    if (!state.publicReady) { toast("Blockchain contracts are not accessible. Check the addresses and RPC connection.", "error"); return false; }
    return true;
  }

  function setBusy(isBusy) {
    state.busy = isBusy;
    $("donateButton").disabled = isBusy || !state.configured;
    $("releaseButton").disabled = isBusy;
    $("connectButton").disabled = isBusy;
    renderClaim();
  }

  async function claimTokens() {
    if (state.busy || !(await ensureWalletReady())) return;
    try {
      setBusy(true);
      const token = state.token.connect(state.signer);
      if (await token.hasClaimed(state.account)) throw new Error("This wallet already claimed its 100 AAS.");
      toast("Confirm the one-time claim in MetaMask.");
      const tx = await token.claimTokens();
      toast("Claim submitted. Waiting for confirmation…", "info", tx.hash);
      await tx.wait();
      toast("100 AAS received. You can now support a cause!", "success", tx.hash);
      await refreshAll();
    } catch (error) { toast(friendlyError(error), "error"); }
    finally { setBusy(false); }
  }

  function openModal(id) {
    if (!CAMPAIGNS[id]) return;
    state.modalId = id;
    $("donationAmount").value = "25";
    document.querySelectorAll(".amount-preset").forEach(b => b.classList.toggle("selected", b.dataset.amount === "25"));
    renderModal();
    $("donationDialog").showModal();
  }

  function renderModal() {
    const c = CAMPAIGNS[state.modalId];
    const s = state.stats[c.id];
    const donated = s ? onChain(s.donated) : null;
    const goal = s ? onChain(s.goal) : c.goal;
    setText("modalTitle", `${c.name} — ${c.subtitle}`);
    setText("modalDescription", c.description);
    $("modalImage").src = `assets/${c.image}`;
    $("modalImage").alt = `Illustrative image of ${c.subtitle}`;
    setText("modalRaised", donated === null ? "Awaiting deployment" : `${formatAas(donated)} AAS`);
    setText("modalGoal", `Goal ${goal} AAS`);
    setText("modalPercent", donated === null ? "Preview mode" : `${formatAas(donated / goal * 100)}% of goal`);
    $("modalProgress").style.width = `${donated === null ? 0 : L.goalProgress(donated, goal)}%`;
    $("donateButton").disabled = !state.configured || state.busy;
    updateDonateLabel();
    setText("modalHint", state.configured ? "MetaMask will request approval if needed, then ask you to sign the donation." : "Preview mode — deploy the contracts to enable real donations.");
  }

  function updateDonateLabel() {
    const amount = $("donationAmount").value.trim() || "0";
    setText("donateButton", state.busy ? "Confirming donation…" : `Donate ${amount} AAS →`);
  }

  async function donate(event) {
    event.preventDefault();
    if (state.busy || !(await ensureWalletReady())) return;
    let amount;
    try {
      amount = ethers.parseUnits(L.cleanAmount($("donationAmount").value), 18);
      const actualBalance = await state.token.balanceOf(state.account);
      if (amount > actualBalance) throw new Error(`Insufficient AAS. Your wallet has ${formatAas(onChain(actualBalance))} AAS.`);
    } catch (error) { toast(friendlyError(error), "error"); return; }

    try {
      setBusy(true);
      const token = state.token.connect(state.signer);
      const vault = state.vault.connect(state.signer);
      const allowance = await token.allowance(state.account, CFG.vaultAddress);
      if (allowance < amount) {
        toast("Step 1/2: Approve the exact AAS amount in MetaMask.");
        const approvalTx = await token.approve(CFG.vaultAddress, amount);
        toast("Approval submitted. Waiting for confirmation…", "info", approvalTx.hash);
        await approvalTx.wait();
      }
      toast("Step 2/2: Confirm your donation in MetaMask.");
      const tx = await vault.donate(state.modalId, amount);
      toast("Donation submitted. Waiting for Sepolia confirmation…", "info", tx.hash);
      await tx.wait();
      $("donationDialog").close();
      toast(`Thank you! ${formatAas(onChain(amount))} AAS donated to ${CAMPAIGNS[state.modalId].name}.`, "success", tx.hash);
      await refreshAll();
    } catch (error) { toast(friendlyError(error), "error"); }
    finally { setBusy(false); updateDonateLabel(); }
  }

  async function releaseFunds(event) {
    event.preventDefault();
    if (state.busy || !(await ensureWalletReady())) return;
    const id = Number($("releaseCampaign").value);
    const reason = $("releaseReason").value.trim();
    let amount;
    try {
      amount = ethers.parseUnits(L.cleanAmount($("releaseAmount").value), 18);
      const explanationLength = new TextEncoder().encode(reason).length;
      if (explanationLength < 3 || explanationLength > 160) throw new Error("Explanation must be 3–160 UTF-8 bytes.");
      if (!state.vaultOwner || state.account.toLowerCase() !== state.vaultOwner.toLowerCase()) throw new Error("Only the vault owner can release funds.");
      const stats = await state.vault.getCampaignStats(id);
      if (amount > stats.held) throw new Error(`Insufficient funds in this campaign's vault (available ${formatAas(onChain(stats.held))} AAS).`);
    } catch (error) { toast(friendlyError(error), "error"); return; }

    try {
      setBusy(true);
      toast("Confirm the admin release in MetaMask. The explanation will be public.");
      const tx = await state.vault.connect(state.signer).releaseFunds(id, amount, reason);
      toast("Release submitted. Waiting for confirmation…", "info", tx.hash);
      await tx.wait();
      $("releaseAmount").value = "";
      $("releaseReason").value = "";
      toast(`${formatAas(onChain(amount))} AAS released to ${CAMPAIGNS[id].name}'s assigned wallet.`, "success", tx.hash);
      await refreshAll();
    } catch (error) { toast(friendlyError(error), "error"); }
    finally { setBusy(false); }
  }

  function bindUI() {
    $("connectButton").addEventListener("click", async () => {
      if (state.account && !isOnSepolia()) await ensureWalletReady();
      else await connectWallet();
    });
    $("claimButton").addEventListener("click", claimTokens);
    $("refreshButton").addEventListener("click", refreshAll);
    $("activityFilter").addEventListener("change", renderEvents);
    $("closeModal").addEventListener("click", () => $("donationDialog").close());
    $("donationDialog").addEventListener("click", event => { if (event.target === $("donationDialog")) $("donationDialog").close(); });
    $("donateForm").addEventListener("submit", donate);
    $("adminForm").addEventListener("submit", releaseFunds);
    $("releaseCampaign").addEventListener("change", updateReleaseSummary);
    $("donationAmount").addEventListener("input", () => {
      document.querySelectorAll(".amount-preset").forEach(btn => btn.classList.toggle("selected", btn.dataset.amount === $("donationAmount").value.trim()));
      updateDonateLabel();
    });
    document.querySelectorAll(".amount-preset").forEach(btn => btn.addEventListener("click", () => {
      $("donationAmount").value = btn.dataset.amount;
      document.querySelectorAll(".amount-preset").forEach(b => b.classList.toggle("selected", b === btn));
      updateDonateLabel();
    }));
    $("menuButton").addEventListener("click", () => {
      const open = $("mainNav").classList.toggle("open");
      $("menuButton").setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".main-nav a").forEach(link => link.addEventListener("click", () => {
      $("mainNav").classList.remove("open");
      $("menuButton").setAttribute("aria-expanded", "false");
    }));
    if (window.ethereum?.on) {
      window.ethereum.on("accountsChanged", () => syncWallet(true));
      window.ethereum.on("chainChanged", () => { state.walletChainId = null; syncWallet(true); });
    }
  }

  async function start() {
    bindUI();
    renderAll();
    if (!L) { toast("A required UI helper failed to load.", "error"); return; }
    if (!ethers) {
      // Offline design previews should not look broken just because the CDN is
      // unreachable. Missing ethers is an error only when live contracts are set.
      if (state.configured || CFG.tokenAddress || CFG.vaultAddress) {
        $("rpcBanner").hidden = false;
        setText("rpcErrorMessage", "ethers.js did not load. Check your internet connection; live contract actions require it.");
      }
      return;
    }
    // Initialize public statistics independently of the user's wallet.
    await initBlockchain();
    await syncWallet(true);
    renderAll();
  }
  start().catch(error => { console.error(error); toast(friendlyError(error), "error"); });
})();
