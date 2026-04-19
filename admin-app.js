// --- CUSTOM UI SYSTEM ALERTS ---
function adminAlert(title, text) {
    const modal = document.getElementById('admin-alert-modal');
    const titleEl = document.getElementById('admin-alert-title');
    const textEl = document.getElementById('admin-alert-text');
    
    if (modal && titleEl && textEl) {
        titleEl.innerText = title;
        textEl.innerText = text;
        modal.style.display = 'flex';
    } else {
        alert(`${title}\n\n${text}`);
    }
}

// --- CUSTOM UI IMAGE VIEWER ---
function showImageModal(src, titleText) {
    const modal = document.getElementById('admin-image-modal');
    const titleEl = document.getElementById('admin-image-title');
    const imgEl = document.getElementById('admin-image-content');
    
    if (modal && titleEl && imgEl) {
        titleEl.innerText = titleText;
        imgEl.src = src;
        modal.style.display = 'flex';
    }
}

// --- ADMIN AUTH LOGIC ---
if (localStorage.getItem('adminLoggedIn') !== 'true' && !window.location.pathname.includes('admin-login.html')) {
    window.location.href = 'admin-login.html';
}

function adminLogout() {
    localStorage.removeItem('adminLoggedIn');
    window.location.href = 'admin-login.html';
}

function handleAdminLogin(e) {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim().toLowerCase();
    const pass = document.getElementById('admin-pass').value;
    
    if (email === 'admin@safetransfer.ph' && pass === 'admin123') {
      localStorage.setItem('adminLoggedIn', 'true');
      window.location.href = 'admin-dashboard.html';
    } else {
      adminAlert('Access Denied', 'Invalid Admin Credentials.');
    }
}

// --- TAB SWITCHING ---
function switchAdminTab(tabName) {
    document.querySelectorAll('.content-grid > .dash-card > div').forEach(div => {
        div.classList.add('hidden');
    });
    document.querySelectorAll('.top-nav-item').forEach(tab => {
        tab.classList.remove('active');
    });

    document.getElementById('view-' + tabName).classList.remove('hidden');
    document.getElementById('tab-' + tabName).classList.add('active');
}

function formatPHP(amount) {
    return 'PHP ' + parseFloat(amount).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

// --- CORE RENDER FUNCTION ---
function renderAdminDashboard() {
    let transactions = JSON.parse(localStorage.getItem('transactions'));
    if (!transactions || transactions.length === 0) {
        transactions = [
          { id: 4, date: 'Oct 26, 2026', type: 'Transfer', counterparty: 'ShoeCollectorPH', desc: 'Sneakers', amount: 4500, fee: 67.5, delivery: '1-3 Days', status: 'Pending Verification' },
          { id: 3, date: 'Oct 25, 2026', type: 'Transfer', counterparty: 'TechStorePH', desc: 'Used Laptop Core i5', amount: 1500, fee: 22.5, delivery: '3-7 Days', status: 'On Hold' },
          { id: 2, date: 'Oct 24, 2026', type: 'Deposit', counterparty: 'Linked Bank Account', desc: 'Deposit', amount: 5000, fee: 0, status: 'Completed' },
          { id: 1, date: 'Oct 19, 2026', type: 'Transfer', counterparty: 'FreelanceHub', desc: 'Services', amount: 3400, fee: 51, delivery: '14 Days', status: 'Disputed' }
        ];
        localStorage.setItem('transactions', JSON.stringify(transactions));
    }

    let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC'));
    if (!pendingKYC || pendingKYC.length === 0) {
        if (localStorage.getItem('kycStatus') !== 'Approved') {
            pendingKYC = [{ id: 999, name: 'Juan Dela Cruz', email: 'juan.delacruz@email.com', idType: 'National ID', imageData: 'https://via.placeholder.com/600x400/18181b/f59e0b?text=Simulated+ID+Document' }];
            localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
        } else {
            pendingKYC = [];
        }
    }

    // --- KPI METRICS ---
    let totalVolume = transactions.reduce((sum, txn) => {
        return (txn.type === 'Deposit' || txn.status === 'Completed' || txn.status === 'On Hold') ? sum + txn.amount : sum;
    }, 0);
    
    let totalRevenue = transactions.reduce((sum, txn) => {
        if (txn.type === 'Subscription' && txn.status === 'Completed') {
            return sum + txn.amount; 
        }
        if (txn.fee && txn.status !== 'Refunded') {
            return sum + txn.fee; 
        }
        return sum;
    }, 0);
    
    let flaggedCount = transactions.filter(t => t.status === 'Pending Verification' || t.status === 'Disputed').length;

    if(document.getElementById('kpi-volume')) document.getElementById('kpi-volume').textContent = formatPHP(totalVolume);
    if(document.getElementById('kpi-revenue')) document.getElementById('kpi-revenue').textContent = formatPHP(totalRevenue); 
    if(document.getElementById('kpi-pending')) document.getElementById('kpi-pending').textContent = pendingKYC.length;
    if(document.getElementById('kpi-flagged')) document.getElementById('kpi-flagged').textContent = flaggedCount;

    // --- 1. HOME: RECENT TXNS ---
    const recentList = document.getElementById('recent-txns-list');
    if (recentList) {
        recentList.innerHTML = '';
        transactions.slice(0, 5).forEach(txn => {
            let iconClass = 'icon-success';
            if(txn.status === 'On Hold' || txn.status === 'Pending Verification') iconClass = 'icon-warning';
            if(txn.status === 'Disputed') iconClass = 'icon-danger';

            recentList.innerHTML += `
            <div class="txn-item">
              <div class="txn-info">
                <div class="txn-dot ${iconClass}"></div>
                <div>
                  <div style="font-weight: 600; color: var(--dash-text);">${txn.type} to ${txn.counterparty}</div>
                  <div style="font-size: 0.8rem; color: var(--dash-muted);">${txn.date} • ${txn.status}</div>
                </div>
              </div>
              <div style="font-weight: 600; color: var(--dash-text);">${formatPHP(txn.amount)}</div>
            </div>`;
        });
    }

    // --- 2. GLOBAL LEDGER ---
    const ledgerBody = document.getElementById('admin-ledger-body');
    if (ledgerBody) {
        ledgerBody.innerHTML = '';
        transactions.forEach(txn => {
           let badgeColor = 'var(--dash-muted)';
           if(txn.status === 'Completed') badgeColor = 'var(--dash-success)';
           if(txn.status === 'On Hold') badgeColor = 'var(--dash-accent)';
           if(txn.status === 'Disputed') badgeColor = 'var(--dash-danger)';
           
           let feeDisplay = txn.fee ? `<span style="color: var(--dash-purple); font-weight: 600;">+${formatPHP(txn.fee)}</span>` : '-';
           if(txn.type === 'Subscription') feeDisplay = `<span style="color: var(--dash-purple); font-weight: 600;">+${formatPHP(txn.amount)}</span>`;
           
           ledgerBody.innerHTML += `<tr>
             <td style="color: var(--dash-muted)">#${txn.id.toString().slice(-4)}</td>
             <td>${txn.date}</td>
             <td>${txn.type}</td>
             <td style="font-weight: 600;">${formatPHP(txn.amount)}</td>
             <td>${feeDisplay}</td>
             <td><span style="color: ${badgeColor}; font-size: 0.8rem; font-weight: 600; text-transform: uppercase;">${txn.status}</span></td>
           </tr>`;
        });
    }

    // --- 3. KYC TABLE ---
    const kycBody = document.getElementById('admin-kyc-body');
    if (kycBody) {
        kycBody.innerHTML = '';
        if (pendingKYC.length === 0) {
            kycBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--dash-muted); padding: 2rem;">No pending KYC applications.</td></tr>`;
        } else {
            pendingKYC.forEach((user, index) => {
                kycBody.innerHTML += `
                    <tr>
                        <td><strong>${user.name}</strong><br><span style="font-size:0.8rem; color:var(--dash-muted)">${user.email}</span></td>
                        <td>${user.idType}</td>
                        <td><a href="#" onclick="viewDocument(${index}); return false;" style="color: var(--dash-accent); text-decoration: none; font-weight: 600;">View Document</a></td>
                        <td>
                            <button onclick="approveKYC(${index}, '${user.email}')" class="btn-resolve">Approve</button>
                            <button onclick="rejectKYC(${index})" class="btn-danger" style="margin-left: 5px;">Reject</button>
                        </td>
                    </tr>
                `;
            });
        }
    }

    // --- 4. DISPUTES & APPROVALS ---
    const disputesBody = document.getElementById('admin-disputes-body');
    if (disputesBody) {
        disputesBody.innerHTML = '';
        let priorityTxns = transactions.filter(t => ['Pending Verification', 'Disputed'].includes(t.status));
        
        if (priorityTxns.length === 0) {
            disputesBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--dash-muted); padding: 2rem;">No escrows require action.</td></tr>`;
        } else {
            priorityTxns.forEach(txn => {
                let actionHtml = '';
                let statusText = '';
                let evidenceLink = '-'; 

                if (txn.status === 'Pending Verification') {
                    statusText = '<span style="color: var(--dash-muted); font-size: 0.75rem; font-weight: 700;">PENDING</span>';
                    actionHtml = `<button onclick="approveEscrow(${txn.id})" class="btn-resolve">Approve Escrow</button>`;
                } 
                else {
                    statusText = '<span style="color: var(--dash-danger); font-size: 0.75rem; font-weight: 700;">DISPUTED</span>';
                    evidenceLink = `<a href="#" onclick="viewDisputeEvidence(${txn.id}); return false;" style="color: var(--dash-info); text-decoration: none; font-weight: 600;">View File</a>`;
                    actionHtml = `
                        <button onclick="resolveDispute(${txn.id}, 'buyer')" class="btn-refund-blue" style="margin-bottom: 4px;">Refund Buyer</button>
                        <button onclick="resolveDispute(${txn.id}, 'seller')" class="btn-resolve">Pay Seller</button>
                    `;
                }
                
                disputesBody.innerHTML += `<tr>
                  <td>#${txn.id.toString().slice(-4)}<br><div style="margin-top:4px;">${statusText}</div></td>
                  <td>${txn.counterparty}</td>
                  <td style="font-weight: 600;">${formatPHP(txn.amount)}</td>
                  <td>${evidenceLink}</td>
                  <td>${actionHtml}</td>
                </tr>`;
            });
        }
    }

    // --- 5. MANAGE USERS TABLE (FIXED: SUSPENSION LOGIC) ---
    const usersBody = document.getElementById('admin-users-body');
    if (usersBody) {
        // Juan Logic
        let juanEmail = 'juan.delacruz@email.com';
        let juanStatus = localStorage.getItem('userStatus_' + juanEmail) || 'ACTIVE';
        let juanKyc = localStorage.getItem('kycStatus') === 'Approved' ? 'ACTIVE (KYC TIER 2)' : 'PENDING KYC';
        let juanBadge = localStorage.getItem('kycStatus') === 'Approved' ? 'var(--dash-success)' : 'var(--dash-accent)';
        
        if(juanStatus === 'SUSPENDED') {
            juanKyc = 'SUSPENDED';
            juanBadge = 'var(--dash-danger)';
        }

        let juanBtnText = juanStatus === 'SUSPENDED' ? 'Unsuspend' : 'Suspend';
        let juanBtnClass = juanStatus === 'SUSPENDED' ? 'btn-outline-admin' : 'btn-danger';

        // Maria Logic (Hardcoded Demo User)
        let mariaEmail = 'maria.santos@email.com';
        let mariaStatus = localStorage.getItem('userStatus_' + mariaEmail) || 'ACTIVE';
        let mariaKyc = mariaStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
        let mariaBadge = mariaStatus === 'SUSPENDED' ? 'var(--dash-danger)' : 'var(--dash-success)';
        let mariaBtnText = mariaStatus === 'SUSPENDED' ? 'Unsuspend' : 'Suspend';
        let mariaBtnClass = mariaStatus === 'SUSPENDED' ? 'btn-outline-admin' : 'btn-danger';

        usersBody.innerHTML = `
            <tr>
               <td style="color: var(--dash-muted)">USR-1205</td>
               <td><strong>Juan Dela Cruz</strong><br><span style="font-size:0.8rem; color:var(--dash-muted)">${juanEmail}</span></td>
               <td><span style="color: ${juanBadge}; font-weight: 600; font-size: 0.8rem;">${juanKyc}</span></td>
               <td>
                   <button class="btn-view-orange" onclick="viewUser('USR-1205', 'Juan Dela Cruz', '${juanEmail}', '${juanKyc}')" style="margin-right: 5px;">View Account</button>
                   <button class="${juanBtnClass}" onclick="toggleUserSuspension('${juanEmail}')">${juanBtnText}</button>
               </td>
            </tr>
            <tr>
               <td style="color: var(--dash-muted)">USR-1204</td>
               <td><strong>Maria Santos</strong><br><span style="font-size:0.8rem; color:var(--dash-muted)">${mariaEmail}</span></td>
               <td><span style="color: ${mariaBadge}; font-weight: 600; font-size: 0.8rem;">${mariaKyc}</span></td>
               <td>
                   <button class="btn-view-orange" onclick="viewUser('USR-1204', 'Maria Santos', '${mariaEmail}', '${mariaKyc}')" style="margin-right: 5px;">View Account</button>
                   <button class="${mariaBtnClass}" onclick="toggleUserSuspension('${mariaEmail}')">${mariaBtnText}</button>
               </td>
            </tr>
        `;
    }
}

// --- ADMIN ACTIONS ---

function toggleUserSuspension(email) {
    let currentStatus = localStorage.getItem('userStatus_' + email) || 'ACTIVE';
    if (currentStatus === 'ACTIVE') {
        localStorage.setItem('userStatus_' + email, 'SUSPENDED');
        adminAlert('Account Suspended', `The account for ${email} has been successfully suspended.`);
    } else {
        localStorage.setItem('userStatus_' + email, 'ACTIVE');
        adminAlert('Account Restored', `The account for ${email} has been restored to Active status.`);
    }
    renderAdminDashboard();
}

function viewUser(id, name, email, status) {
    const modal = document.getElementById('user-profile-modal');
    if (modal) {
        document.getElementById('modal-user-id').textContent = id;
        document.getElementById('modal-user-name').textContent = name;
        document.getElementById('modal-user-email').textContent = email;
        
        let statusEl = document.getElementById('modal-user-status');
        statusEl.textContent = status;
        statusEl.style.color = status.includes('ACTIVE') ? 'var(--dash-success)' : 'var(--dash-danger)';
        
        modal.style.display = 'flex';
    } else {
        adminAlert('USER PROFILE', `Account ID: ${id}\nFull Name: ${name}\nEmail: ${email}\nSecurity Status: ${status}`);
    }
}

function viewDocument(index) {
    let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
    let user = pendingKYC[index];
    
    if (user && user.imageData) {
        showImageModal(user.imageData, `KYC Document: ${user.name}`);
    } else {
        adminAlert("Error", "Document data not found.");
    }
}

function viewDisputeEvidence(txnId) {
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let txn = transactions.find(t => t.id === txnId);
    
    let imgSrc = '';
    if (txn && txn.evidenceData) {
        imgSrc = txn.evidenceData;
    } else {
        imgSrc = `https://via.placeholder.com/800x600/18181b/ef4444?text=Simulated+Evidence+For+Txn+%23${txnId}`;
    }
    
    showImageModal(imgSrc, `Dispute Evidence: Transaction #${txnId}`);
}

function approveKYC(index, email) {
    let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
    pendingKYC.splice(index, 1);
    localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
    localStorage.setItem('kycStatus', 'Approved'); 
    
    adminAlert('KYC Approved', `The account for ${email} has been Verified and upgraded to Tier 2.`);
    renderAdminDashboard();
}

function rejectKYC(index) {
    let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
    pendingKYC.splice(index, 1);
    localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
    localStorage.setItem('kycStatus', 'Rejected');
    
    adminAlert('KYC Rejected', 'The identity verification application has been securely rejected.');
    renderAdminDashboard();
}

function approveEscrow(txnId) {
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let txnIndex = transactions.findIndex(t => t.id === txnId);
    
    if (txnIndex !== -1) {
        transactions[txnIndex].status = 'On Hold';
        localStorage.setItem('transactions', JSON.stringify(transactions));
        
        adminAlert('Escrow Approved', `The funds for transaction #${txnId} are now officially locked. The buyer can manage the release.`);
        renderAdminDashboard();
    }
}

function resolveDispute(txnId, resolution) {
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let txnIndex = transactions.findIndex(t => t.id === txnId);
    let userBalance = parseFloat(localStorage.getItem('userBalance')) || 12500;
    
    if (txnIndex !== -1) {
        let amt = transactions[txnIndex].amount;
        
        if (resolution === 'buyer') {
            transactions[txnIndex].status = 'Refunded';
            userBalance += amt; 
            adminAlert('Dispute Resolved: Buyer Won', `A full refund of ${formatPHP(amt)} has been securely returned to the Buyer's wallet.`);
        } else {
            transactions[txnIndex].status = 'Completed';
            adminAlert('Dispute Resolved: Seller Won', `The locked funds (${formatPHP(amt)}) have been successfully released to the Seller.`);
        }
        
        localStorage.setItem('transactions', JSON.stringify(transactions));
        localStorage.setItem('userBalance', userBalance);
        renderAdminDashboard();
    }
}

// --- INITIALIZE ---
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('admin-dashboard')) {
        renderAdminDashboard();
    }
});

// --- REAL-TIME SYNC ---
window.addEventListener('storage', function(e) {
    if (e.key === 'transactions' || e.key === 'pendingKYC' || e.key.startsWith('userStatus_')) {
        if (window.location.pathname.includes('admin-dashboard')) {
            renderAdminDashboard();
        }
    }
});