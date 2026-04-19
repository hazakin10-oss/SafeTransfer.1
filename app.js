// --- STATE MANAGEMENT ---
let isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
let userBalance = parseFloat(localStorage.getItem('userBalance')) || 12500;
let currentEscrowId = localStorage.getItem('currentEscrowId');
let pendingWithdrawal = null;

let currentTab = 'dashboard';
let previousTab = 'dashboard';

let transactions = JSON.parse(localStorage.getItem('transactions')) || [
  { id: 4, date: 'Oct 26, 2026', type: 'Transfer', counterparty: 'ShoeCollectorPH', desc: 'Sneakers', amount: 4500, status: 'Pending Verification' },
  { id: 3, date: 'Oct 25, 2026', type: 'Transfer', counterparty: 'TechStorePH', desc: 'Used Laptop Core i5', amount: 1500, status: 'On Hold' },
  { id: 2, date: 'Oct 24, 2026', type: 'Deposit', counterparty: 'Linked Bank Account', desc: 'Deposit', amount: 5000, status: 'Completed' },
  { id: 1, date: 'Oct 19, 2026', type: 'Transfer', counterparty: 'FreelanceHub', desc: 'Services', amount: 3400, status: 'Disputed' }
];

function saveState() {
  localStorage.setItem('isLoggedIn', isLoggedIn);
  localStorage.setItem('userBalance', userBalance);
  localStorage.setItem('transactions', JSON.stringify(transactions));
  if(currentEscrowId) localStorage.setItem('currentEscrowId', currentEscrowId);
}

function formatPHP(amount) {
  return 'PHP ' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

function getCurrentDate() {
  return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// Global Translation Helper
window.t = function(enStr, phStr) {
    return (localStorage.getItem('appLang') || 'EN') === 'PH' ? phStr : enStr;
}

// --- CUSTOM UI MODALS ---
window.uiAlert = function(title, text) {
    const titleEl = document.getElementById('ui-alert-title');
    const textEl = document.getElementById('ui-alert-text');
    const modalEl = document.getElementById('ui-alert-modal');
    if (titleEl && textEl && modalEl) {
        titleEl.innerText = title;
        textEl.innerText = text;
        modalEl.style.display = 'flex';
    } else {
        alert(`${title}\n\n${text}`);
    }
}

window.uiConfirm = function(title, text, confirmCallback) {
    const titleEl = document.getElementById('ui-confirm-title');
    const textEl = document.getElementById('ui-confirm-text');
    const confirmBtn = document.getElementById('ui-confirm-btn');
    const modalEl = document.getElementById('ui-confirm-modal');
    
    if (titleEl && textEl && confirmBtn && modalEl) {
        titleEl.innerText = title;
        textEl.innerText = text;
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
        
        newBtn.addEventListener('click', () => {
            modalEl.style.display = 'none';
            confirmCallback();
        });
        modalEl.style.display = 'flex';
    } else {
        if(confirm(`${title}\n\n${text}`)) confirmCallback();
    }
}

// --- SPA TAB SWITCHING & DYNAMIC BACK LOGIC ---
window.switchTab = function(tabName) {
    if (tabName !== currentTab) {
        previousTab = currentTab;
        currentTab = tabName;
    }

    document.querySelectorAll('.dash-view').forEach(view => view.classList.remove('active'));
    document.querySelectorAll('.sidebar-link').forEach(link => link.classList.remove('active'));

    const targetView = document.getElementById('view-' + tabName);
    const targetLink = document.getElementById('nav-' + tabName);
    
    if (targetView) targetView.classList.add('active');
    if (targetLink) targetLink.classList.add('active');
    
    const lang = localStorage.getItem('appLang') || 'EN';
    let rawBackText = previousTab === 'wallet' ? 'Wallet' : 'Dashboard';
    let displayBackText = lang === 'PH' ? (previousTab === 'wallet' ? 'Aking Wallet' : 'Dashboard') : (previousTab === 'wallet' ? 'Wallet' : 'Dashboard');
    let prefix = lang === 'PH' ? 'Bumalik sa ' : 'Back to ';
    
    document.querySelectorAll('.btn-back').forEach(btn => {
        btn.innerHTML = `&larr; <span data-en="Back to ${rawBackText}" data-ph="${prefix}${displayBackText}">${prefix}${displayBackText}</span>`;
    });

    if (tabName === 'transfer') updateTransferFee();
}

window.goBack = function() {
    let target = previousTab || 'dashboard';
    if(target === 'escrow-details') target = 'dashboard'; 
    switchTab(target);
}

// --- CORE APP RENDER LOGIC ---
window.renderApp = function() {
    const planNameEl = document.getElementById('sidebar-plan-name');
    const planDescEl = document.getElementById('sidebar-plan-desc');
    const userPlan = localStorage.getItem('userPlan') || 'Standard';
    if (planNameEl && planDescEl) {
        if (userPlan === 'Pro') {
            planNameEl.textContent = 'Pro Freelancer';
            planDescEl.textContent = t('Discounted 1.0% Escrow Fees', 'May Diskwentong 1.0% Bayad');
        } else {
            planNameEl.textContent = 'Standard Plan';
            planDescEl.textContent = t('1.5% Escrow Fees', '1.5% Bayad sa Escrow');
        }
    }

    const displayBalance = document.getElementById('display-balance');
    const walletBalance = document.getElementById('wallet-balance');
    if (displayBalance) displayBalance.textContent = formatPHP(userBalance);
    if (walletBalance) walletBalance.textContent = formatPHP(userBalance);
    
    const greetingDate = document.getElementById('greeting-date');
    if (greetingDate) {
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        greetingDate.textContent = today.toLocaleDateString('en-US', options);
    }

    // --- SUSPENSION UI INJECTION ---
    const dashboardView = document.getElementById('view-dashboard');
    if (dashboardView) {
        let alertBanner = document.getElementById('account-alert-banner');
        if (!alertBanner) {
            alertBanner = document.createElement('div');
            alertBanner.id = 'account-alert-banner';
            // Insert it right below the welcome text
            const firstDiv = dashboardView.querySelector('div');
            if(firstDiv) firstDiv.insertAdjacentElement('afterend', alertBanner);
        }
        
        let accStatus = localStorage.getItem('userStatus_juan.delacruz@email.com') || 'ACTIVE';
        if (accStatus === 'SUSPENDED') {
            alertBanner.innerHTML = `
                <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-left: 4px solid #ef4444; padding: 1.5rem; border-radius: 12px; margin-bottom: 2rem; margin-top: 1rem;">
                    <h3 style="margin: 0 0 8px 0; color: #ef4444; font-size: 1.1rem; display: flex; align-items: center; gap: 8px;">
                        ⚠️ ACCOUNT SUSPENDED
                    </h3>
                    <p style="margin: 0; color: var(--text-muted); font-size: 0.95rem;">Your account has been suspended by the Admin. You cannot initiate new transfers, deposits, or withdrawals until the issue is resolved.</p>
                </div>
            `;
            // Visually disable action buttons
            document.querySelectorAll('.action-btn').forEach(btn => {
                btn.style.opacity = '0.4';
                btn.style.pointerEvents = 'none';
            });
        } else {
            alertBanner.innerHTML = '';
            // Restore action buttons
            document.querySelectorAll('.action-btn').forEach(btn => {
                btn.style.opacity = '1';
                btn.style.pointerEvents = 'auto';
            });
        }
    }

    const activeEscrows = transactions.filter(t => t.status === 'On Hold' || t.status === 'Pending Verification').length;
    const pendingDisputes = transactions.filter(t => t.status === 'Disputed').length;
    const escrowCountEl = document.getElementById('display-escrow-count');
    const disputeCountEl = document.getElementById('display-dispute-count');
    if (escrowCountEl) escrowCountEl.textContent = activeEscrows;
    if (disputeCountEl) disputeCountEl.textContent = pendingDisputes;

    const chartContainer = document.getElementById('cashflow-bars');
    if (chartContainer && transactions.length > 0) {
      const chartTxns = transactions.slice(0, 8).reverse(); 
      let maxAmt = Math.max(...chartTxns.map(t => t.amount)); if(maxAmt === 0) maxAmt = 1;
      let totalIn = 0; chartContainer.innerHTML = '';
      chartTxns.forEach(txn => {
        let isIn = (txn.type === 'Deposit' || txn.status === 'Refunded'); if(isIn) totalIn += txn.amount;
        let heightPct = Math.max((txn.amount / maxAmt) * 100, 5); let barClass = isIn ? 'bar-in' : 'bar-out';
        chartContainer.innerHTML += `<div class="bar ${barClass}" style="height: ${heightPct}%;" title="${txn.date}: ${txn.type} (${formatPHP(txn.amount)})"></div>`;
      });
      const cashflowTotal = document.getElementById('cashflow-total');
      if(cashflowTotal) cashflowTotal.textContent = totalIn >= 1000 ? `+₱${(totalIn / 1000).toFixed(1)}k` : `+₱${totalIn}`;
    }

    const tbody = document.getElementById('transaction-table-body');
    if (tbody) {
      tbody.innerHTML = '';
      const priorityEscrows = transactions.filter(t => t.status === 'On Hold' || t.status === 'Pending Verification');
      if (priorityEscrows.length > 0) {
        const eTxn = priorityEscrows[0];
        const isPending = eTxn.status === 'Pending Verification';
        const bannerColor = isPending ? '#f59e0b' : 'var(--accent)';
        
        let bannerTitle = isPending ? t('Verification Pending', 'Kasulukuyang Sinusuri') : t('Escrow Lock Active', 'Aktibo ang Escrow');
        let bannerSub = isPending ? t('Waiting for Admin approval', 'Naghihintay ng pag-apruba') : `${t('Funds held securely for', 'Ligtas na hawak ang pondo para kay')} ${eTxn.counterparty}`;
        let manageBtn = t('Manage', 'Pamahalaan');
        
        document.getElementById('active-escrow-container').innerHTML = `
          <div style="background: var(--card-bg); border: 1px solid var(--border-color); border-left: 4px solid ${bannerColor}; padding: 1.5rem; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
            <div>
              <h4 style="color: ${bannerColor}; margin: 0 0 6px 0; font-size: 1.1rem; display: flex; align-items: center; gap: 8px;">
                ${isPending ? '<span style="width: 8px; height: 8px; background: '+bannerColor+'; border-radius: 50%; display: inline-block;"></span>' : ''}
                ${bannerTitle}
              </h4>
              <p style="color: var(--text-muted); margin: 0; font-size: 0.95rem;">${bannerSub}</p>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 800; font-size: 1.3rem; color: var(--text-main); margin-bottom: 8px; letter-spacing: -0.5px;">
                ${formatPHP(eTxn.amount)}
              </div>
              <button onclick="viewEscrow(${eTxn.id})" style="background: transparent; color: ${bannerColor}; border: 1px solid ${bannerColor}; padding: 6px 16px; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s;" onmouseover="this.style.background='${bannerColor}'; this.style.color='#fff';" onmouseout="this.style.background='transparent'; this.style.color='${bannerColor}';">
                ${manageBtn}
              </button>
            </div>
          </div>
        `;
      } else {
        const container = document.getElementById('active-escrow-container');
        if (container) container.innerHTML = '';
      }

      transactions.slice(0,5).forEach(txn => {
        let badgeClass = 'badge-orange';
        let statusText = txn.status;
        if (txn.status === 'Completed') { badgeClass = 'badge-green'; statusText = t('Completed', 'Kumpleto'); }
        else if (txn.status === 'Refunded') { badgeClass = 'badge-blue'; statusText = t('Refunded', 'Binalik'); }
        else if (txn.status === 'Disputed') { badgeClass = 'badge-red'; statusText = t('Disputed', 'May Reklamo'); }
        else if (txn.status === 'Pending Verification') { badgeClass = 'badge-orange'; statusText = t('Pending', 'Nakabinbin'); }
        else if (txn.status === 'On Hold') { statusText = t('On Hold', 'Naka-hold'); }

        let amtClass = (txn.type === 'Deposit' || txn.status === 'Refunded') ? 'amt-pos' : 'amt-neg';
        let amtSign = amtClass === 'amt-pos' ? '+' : '-';

        let typeStr = t(txn.type, txn.type === 'Deposit' ? 'Papasok' : (txn.type === 'Withdrawal' ? 'Palabas' : 'Paglipat'));

        tbody.innerHTML += `
          <tr ${['On Hold', 'Pending Verification', 'Disputed'].includes(txn.status) ? `style="cursor: pointer;" onclick="viewEscrow(${txn.id})"` : ''}>
            <td style="color: var(--text-muted);">${txn.date}</td>
            <td style="font-weight: 500;">${typeStr}</td>
            <td>${txn.counterparty}</td>
            <td class="${amtClass}">${amtSign}${formatPHP(txn.amount)}</td>
            <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
          </tr>
        `;
      });
    }

    const escrowBody = document.getElementById('escrow-list-body');
    if (escrowBody) {
        escrowBody.innerHTML = '';
        const priorityEscrows = transactions.filter(t => ['On Hold', 'Pending Verification', 'Disputed'].includes(t.status));
        if(priorityEscrows.length === 0) escrowBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: var(--text-muted);">${t('No active escrows.', 'Walang aktibong escrow.')}</td></tr>`;
        
        priorityEscrows.forEach(txn => {
            let badgeClass = txn.status === 'Disputed' ? 'badge-red' : 'badge-orange';
            let statusText = txn.status;
            if(statusText === 'Pending Verification') statusText = t('Pending', 'Nakabinbin');
            else if(statusText === 'On Hold') statusText = t('On Hold', 'Naka-hold');
            else if(statusText === 'Disputed') statusText = t('Disputed', 'May Reklamo');

            let manageBtn = t('Manage', 'Pamahalaan');
            
            escrowBody.innerHTML += `
              <tr>
                <td style="color: var(--text-muted);">${txn.date}</td>
                <td style="font-weight: 500;">${txn.desc}</td>
                <td style="font-weight: 700;">${formatPHP(txn.amount)}</td>
                <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
                <td><button onclick="viewEscrow(${txn.id})" style="background:transparent; border:1px solid var(--accent); color:var(--accent); padding:4px 10px; border-radius:4px; cursor:pointer;">${manageBtn}</button></td>
              </tr>
            `;
        });
    }

    const historyBody = document.getElementById('history-list-body');
    if (historyBody) {
        historyBody.innerHTML = '';
        transactions.forEach(txn => {
            let badgeClass = 'badge-orange';
            let statusText = txn.status;
            if (txn.status === 'Completed') { badgeClass = 'badge-green'; statusText = t('Completed', 'Kumpleto'); }
            else if (txn.status === 'Refunded') { badgeClass = 'badge-blue'; statusText = t('Refunded', 'Binalik'); }
            else if (txn.status === 'Disputed') { badgeClass = 'badge-red'; statusText = t('Disputed', 'May Reklamo'); }
            else if (txn.status === 'Pending Verification') { badgeClass = 'badge-orange'; statusText = t('Pending', 'Nakabinbin'); }
            else if (txn.status === 'On Hold') { statusText = t('On Hold', 'Naka-hold'); }
            
            let typeStr = t(txn.type, txn.type === 'Deposit' ? 'Papasok' : (txn.type === 'Withdrawal' ? 'Palabas' : 'Paglipat'));

            historyBody.innerHTML += `
              <tr>
                <td style="color: var(--text-muted); font-size: 0.8rem;">#${txn.id.toString().slice(-4)}</td>
                <td>${txn.date}</td>
                <td style="font-weight: 500;">${typeStr}</td>
                <td>${txn.desc || txn.counterparty}</td>
                <td style="font-weight: 700;">${formatPHP(txn.amount)}</td>
                <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
              </tr>
            `;
        });
    }

    const notifDot = document.getElementById('notif-dot');
    if (notifDot) notifDot.style.display = transactions.some(t => t.status === 'On Hold') ? 'block' : 'none';
}

// --- SUBSCRIPTION PLAN LOGIC ---
window.changePlan = function(plan) {
    document.getElementById('subscription-modal').style.display = 'none';
    let currentPlan = localStorage.getItem('userPlan') || 'Standard';
    
    if (plan === currentPlan) {
        uiAlert("Plan Info", `You are already on the ${plan} plan.`);
        return;
    }

    if (plan === 'Pro') {
        if (userBalance < 500) {
            uiAlert("Failed", "Insufficient balance to upgrade to Pro Freelancer (PHP 500).");
            return;
        }
        uiConfirm("Upgrade to Pro Freelancer?", "This will deduct PHP 500 from your balance and instantly lower your escrow fees to 1.0%.", function() {
            userBalance -= 500;
            transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Subscription', counterparty: 'SafeTransfer Pro', desc: 'Monthly Fee', amount: 500, status: 'Completed' });
            localStorage.setItem('userPlan', 'Pro');
            saveState();
            uiAlert("Success!", "Successfully upgraded to Pro Freelancer!");
            renderApp();
            if (typeof updateTransferFee === 'function') updateTransferFee();
        });
    } else {
        uiConfirm("Downgrade to Standard?", "Your escrow fees will return to the standard 1.5%.", function() {
            localStorage.setItem('userPlan', 'Standard');
            saveState();
            uiAlert("Success", "Successfully downgraded to Standard Plan.");
            renderApp();
            if (typeof updateTransferFee === 'function') updateTransferFee();
        });
    }
}

// --- DYNAMIC FEE CALCULATOR ---
window.updateTransferFee = function() {
    const amtInput = document.getElementById('transfer-amount');
    if (!amtInput) return;
    const amt = parseFloat(amtInput.value) || 0;
    const userPlan = localStorage.getItem('userPlan') || 'Standard';
    
    const rate = userPlan === 'Pro' ? 0.01 : 0.015;
    const fee = amt * rate;
    
    const feeLabel = document.getElementById('transfer-fee-label');
    if (feeLabel) feeLabel.innerText = userPlan === 'Pro' ? 'Protection Fee (1.0% Pro):' : 'Protection Fee (1.5% Standard):';
    
    const displayAmt = document.getElementById('display-transfer-amt');
    if (displayAmt) displayAmt.innerText = 'PHP ' + amt.toFixed(2);
    
    const displayFee = document.getElementById('display-transfer-fee');
    if (displayFee) displayFee.innerText = 'PHP ' + fee.toFixed(2);
    
    const displayTotal = document.getElementById('display-transfer-total');
    if (displayTotal) displayTotal.innerText = 'PHP ' + (amt + fee).toFixed(2);
}

// --- SECURE FORM HANDLING WITH SUSPENSION CHECKS ---
function isAccountSuspended() {
    return (localStorage.getItem('userStatus_juan.delacruz@email.com') || 'ACTIVE') === 'SUSPENDED';
}

window.handleDeposit = function(e) {
  e.preventDefault();
  if (isAccountSuspended()) { uiAlert("Account Suspended", "You cannot deposit funds at this time."); return; }
  
  const amt = parseFloat(document.getElementById('deposit-amount').value);
  const src = document.getElementById('deposit-source').value;
  if(amt > 0) { 
    userBalance += amt; 
    transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Deposit', counterparty: src, desc: 'Deposit', amount: amt, status: 'Completed' }); 
    saveState(); 
    document.getElementById('deposit-amount').value = '';
    uiAlert("Deposit Successful", `Successfully deposited ${formatPHP(amt)} from ${src}.`); 
    renderApp();
    goBack();
  }
}

window.handleWithdraw = function(e) {
  e.preventDefault();
  if (isAccountSuspended()) { uiAlert("Account Suspended", "You cannot withdraw funds at this time."); return; }
  
  const amt = parseFloat(document.getElementById('withdraw-amount').value);
  const dest = document.getElementById('withdraw-dest').value;
  if(amt > userBalance) { uiAlert("Failed", "Error: Insufficient funds in your wallet."); return; }
  
  if(amt > 0) { 
    pendingWithdrawal = { amount: amt, destination: dest }; 
    document.getElementById('otp-modal').style.display = 'flex'; 
  }
}

window.closeOTPModal = function() { 
  document.getElementById('otp-modal').style.display = 'none'; 
  document.getElementById('otp-input').value = ''; 
  pendingWithdrawal = null; 
}

window.confirmWithdrawal = function() {
  const otp = document.getElementById('otp-input').value;
  if(otp.length < 6) { uiAlert("Failed", "Please enter a valid 6-digit OTP."); return; }
  if(pendingWithdrawal) { 
    userBalance -= pendingWithdrawal.amount; 
    transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Withdrawal', counterparty: pendingWithdrawal.destination, desc: 'Withdrawal', amount: pendingWithdrawal.amount, status: 'Completed' }); 
    saveState(); 
    closeOTPModal();
    document.getElementById('withdraw-amount').value = '';
    uiAlert("Security Verified", `Successfully withdrew ${formatPHP(pendingWithdrawal.amount)} to ${pendingWithdrawal.destination}.`); 
    renderApp();
    goBack();
  }
}

window.handleTransfer = function(e) {
  e.preventDefault();
  if (isAccountSuspended()) { uiAlert("Account Suspended", "You cannot initiate transfers at this time."); return; }
  
  const amt = parseFloat(document.getElementById('transfer-amount').value);
  const receiver = document.getElementById('transfer-receiver').value;
  const desc = document.getElementById('transfer-desc').value;
  
  const deliveryEl = document.getElementById('transfer-delivery');
  const termsEl = document.getElementById('transfer-terms');
  const delivery = deliveryEl ? deliveryEl.value : 'standard';
  if (termsEl && !termsEl.checked) { uiAlert("Failed", "You must agree to the Ethical Disclosures and Terms."); return; }

  const userPlan = localStorage.getItem('userPlan') || 'Standard';
  const feeRate = userPlan === 'Pro' ? 0.01 : 0.015;
  const fee = amt * feeRate;
  const totalCost = amt + fee;
  
  if (totalCost > userBalance) { 
      uiAlert("Failed", `Error: Insufficient funds to cover transfer + ${feeRate*100}% platform fee.`); 
      return; 
  }
  
  if (amt > 0) {
    uiConfirm("ANTI-SCAM WARNING", `You are about to lock ${formatPHP(amt)} in escrow for ${receiver}.\n\nSafeTransfer will NEVER ask you to release funds before your delivery period ends and you have inspected the item.\n\nProceed securely?`, function() {
        userBalance -= totalCost;
        transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Transfer', counterparty: receiver, desc: desc, amount: amt, fee: fee, delivery: delivery, status: 'Pending Verification' });
        saveState();
        
        document.getElementById('transfer-receiver').value = '';
        document.getElementById('transfer-desc').value = '';
        document.getElementById('transfer-amount').value = '';
        if(termsEl) termsEl.checked = false;
        
        uiAlert("Transfer Initiated", `${formatPHP(amt)} is pending verification by the Admin. A sustainability fee of ${formatPHP(fee)} was applied.`);
        renderApp();
        goBack();
    });
  }
}

window.handleAddPayment = function(e) {
    e.preventDefault();
    document.getElementById('add-payment-modal').style.display = 'none';
    uiAlert("Verification Success", "Your new payment method has been securely linked to your wallet.");
    e.target.reset();
}

// --- NATIVE ESCROW VIEWER ---
window.viewEscrow = function(id) { 
  localStorage.setItem('currentEscrowId', id);
  renderEscrowDetails(id);
  switchTab('escrow-details');
}

window.renderEscrowDetails = function(id) {
    const txn = transactions.find(t => t.id === id);
    if (!txn) return;
    
    document.getElementById('escrow-counterparty').textContent = txn.counterparty;
    document.getElementById('escrow-item').textContent = txn.desc || 'N/A';
    document.getElementById('escrow-amount').textContent = formatPHP(txn.amount);
    
    const escrowStatusEl = document.getElementById('escrow-status-text');
    const actionsDiv = document.getElementById('escrow-actions');
    const pendingNotice = document.getElementById('pending-notice');
    
    let displayStatus = txn.status;
    let sColor = '#6b7280';
    
    if (txn.status === 'Pending Verification') {
        displayStatus = t('PENDING', 'NAKABINBIN');
        sColor = '#f59e0b';
        actionsDiv.style.display = 'none';
        pendingNotice.style.display = 'block';
    } 
    else if (txn.status === 'On Hold') {
        displayStatus = t('ON HOLD', 'NAKA-HOLD');
        sColor = '#f59e0b';
        actionsDiv.style.display = 'grid';
        pendingNotice.style.display = 'none';
    }
    else {
        if(txn.status === 'Completed') { displayStatus = t('COMPLETED', 'KUMPLETO'); sColor = '#10b981'; }
        if(txn.status === 'Refunded') { displayStatus = t('REFUNDED', 'BINALIK'); sColor = '#3b82f6'; }
        if(txn.status === 'Disputed') { displayStatus = t('DISPUTED', 'MAY REKLAMO'); sColor = '#ef4444'; }
        actionsDiv.style.display = 'none';
        pendingNotice.style.display = 'none';
    }
    
    escrowStatusEl.textContent = displayStatus;
    escrowStatusEl.style.color = sColor;
}

window.confirmReceipt = function() {
  const id = parseInt(localStorage.getItem('currentEscrowId')); 
  const txnIndex = transactions.findIndex(t => t.id === id);
  if (txnIndex !== -1) { 
    transactions[txnIndex].status = 'Completed'; 
    saveState(); 
    uiAlert("Success", "Funds Released successfully! Thank you for using SafeTransfer."); 
    renderApp();
    switchTab('dashboard'); 
  }
}

window.confirmDispute = function() {
  const id = parseInt(localStorage.getItem('currentEscrowId')); 
  const txnIndex = transactions.findIndex(t => t.id === id);
  const reason = document.getElementById('dispute-reason') ? document.getElementById('dispute-reason').value : 'Dispute Filed';
  const evidenceFile = document.getElementById('dispute-evidence');
  
  if (evidenceFile && (!evidenceFile.files || evidenceFile.files.length === 0)) {
      uiAlert("Evidence Required", "Please upload a screenshot or document proving your claim before submitting to arbitration.");
      return;
  }

  if (txnIndex !== -1) { 
    const file = evidenceFile.files[0];
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas'); 
        const MAX_WIDTH = 800; 
        const scaleSize = MAX_WIDTH / img.width; 
        canvas.width = MAX_WIDTH; 
        canvas.height = img.height * scaleSize;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        
        transactions[txnIndex].evidenceData = canvas.toDataURL('image/jpeg', 0.6);
        transactions[txnIndex].status = 'Disputed'; 
        saveState(); 
        
        document.getElementById('dispute-modal').style.display = 'none';
        uiAlert("Arbitration Initiated", `Dispute Filed Successfully.\n\nReason: ${reason}\n\nThe funds are now frozen. Our Arbitration Team will review your case.`);
        renderApp();
        switchTab('dashboard');
      }; 
      img.src = event.target.result;
    }; 
    reader.readAsDataURL(file);
  }
}

// --- INSTANT LOGIN LOGIC ---
window.handleLogin = function(e) {
  e.preventDefault();
  const rawEmail = e.target.querySelector('input[type="email"], input[type="text"]').value;
  const emailInput = rawEmail.trim().toLowerCase();
  
  if (emailInput === 'juan.delacruz@email.com') {
      isLoggedIn = true;
      saveState();
      window.location.href = 'dashboard.html';
      return;
  }
  
  let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
  let userExists = pendingKYC.find(user => user.email.trim().toLowerCase() === emailInput);
  
  if (!userExists) { 
      uiAlert("Login Failed", "Account Not Found. Please register first."); 
      return; 
  }
  
  const kycStatus = localStorage.getItem('kycStatus') || 'Pending';
  if (kycStatus === 'Pending') { 
      uiAlert("Access Denied", "Your account is still under KYC review."); 
      return; 
  } 
  else if (kycStatus === 'Rejected') { 
      uiAlert("Access Denied", "Your KYC was rejected."); 
      return; 
  }
  
  isLoggedIn = true;
  saveState();
  window.location.href = 'dashboard.html';
}

window.handleRegister = function(e) {
  e.preventDefault();
  const pass = document.getElementById('reg-pass').value;
  const conf = document.getElementById('reg-confirm').value;
  if(pass !== conf) { uiAlert("Error", "Passwords do not match."); return; }
  
  const fname = document.getElementById('reg-fname').value;
  const lname = document.getElementById('reg-lname').value;
  const email = document.getElementById('reg-email').value.trim().toLowerCase(); 
  const idType = document.getElementById('reg-idtype').value;
  const fileInput = document.getElementById('reg-photo');
  
  if (fileInput && fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas'); 
        const MAX_WIDTH = 600; 
        const scaleSize = MAX_WIDTH / img.width; 
        canvas.width = MAX_WIDTH; 
        canvas.height = img.height * scaleSize;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        
        let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
        pendingKYC.push({ id: Date.now(), name: fname + " " + lname, email: email, idType: idType, imageData: canvas.toDataURL('image/jpeg', 0.6) });
        
        try { 
          localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC)); 
          localStorage.setItem('kycStatus', 'Pending'); 
          uiAlert("Registration Submitted!", "Your identity verification documents have been sent securely to the Admin Team."); 
          toggleAuth('login');
        } catch (error) { 
          uiAlert("Error", "Image file is too large to save locally."); 
        }
      }; 
      img.src = event.target.result;
    }; 
    reader.readAsDataURL(fileInput.files[0]);
  }
}

window.logout = function() { isLoggedIn = false; saveState(); window.location.href = 'index.html'; }
window.handleForgotPassword = function(e) { e.preventDefault(); uiAlert("Success", "A password reset link has been sent to your email."); }

// --- TRANSLATION ENGINE ---
window.applyLanguage = function(lang) {
    const langToggle = document.getElementById('lang-toggle');
    if(langToggle) langToggle.textContent = lang;
    
    document.querySelectorAll('[data-en]').forEach(el => {
        if (el.dataset[lang.toLowerCase()]) {
            el.innerHTML = el.dataset[lang.toLowerCase()];
        }
    });
    
    renderApp();
    
    if(currentTab === 'escrow-details') {
        renderEscrowDetails(parseInt(localStorage.getItem('currentEscrowId')));
    }
}

// --- ON LOAD INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname.toLowerCase();
  
  if (isLoggedIn && (path.includes('index.html') || path.endsWith('/'))) { 
      window.location.href = 'dashboard.html'; 
      return; 
  }

  const darkModeToggle = document.getElementById("dark-mode-toggle");
  function applyDarkMode(enabled) { 
    document.body.classList[enabled ? 'add' : 'remove']("dark-mode"); 
    if(darkModeToggle) darkModeToggle.textContent = enabled ? "☀️" : "🌙"; 
  }
  
  if(!path.includes('index.html') && !path.endsWith('/')) {
      applyDarkMode(localStorage.getItem("darkModeEnabled") === "true");
  }

  if (darkModeToggle) {
    darkModeToggle.addEventListener("click", () => { 
      const e = document.body.classList.toggle("dark-mode"); 
      localStorage.setItem("darkModeEnabled", e); 
      applyDarkMode(e); 
    });
  }

  if (document.getElementById('view-dashboard')) {
      let currentLang = localStorage.getItem('appLang') || 'EN';
      const langToggle = document.getElementById('lang-toggle');
      if (langToggle) {
          langToggle.addEventListener('click', () => {
              currentLang = currentLang === 'EN' ? 'PH' : 'EN';
              localStorage.setItem('appLang', currentLang);
              applyLanguage(currentLang);
          });
      }
      applyLanguage(currentLang);
  }
});

// --- REAL-TIME SYNC (LISTENS FOR ADMIN CHANGES) ---
window.addEventListener('storage', function(e) {
    if (e.key === 'transactions' || e.key === 'kycStatus' || e.key === 'userBalance' || e.key.startsWith('userStatus_')) {
        transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        userBalance = parseFloat(localStorage.getItem('userBalance')) || 12500;
        
        if (document.getElementById('view-dashboard')) {
            renderApp();
        }
        if (currentTab === 'escrow-details') {
            renderEscrowDetails(parseInt(localStorage.getItem('currentEscrowId')));
        }
    }
});