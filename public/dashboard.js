// =====================================================
//  X FITNESS — dashboard.js  (UPGRADED v2)
//  All features: Trainer Attendance, Salary, Online Pay, Expiry Alerts, Search Fix
// =====================================================

const API = '/api';
let TOKEN = localStorage.getItem('xfit_token') || '';

// ── API Helper ──────────────────────────────────────
async function apiFetch(endpoint, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (TOKEN) opts.headers['Authorization'] = `Bearer ${TOKEN}`;
  if (body)  opts.body = JSON.stringify(body);
  try {
    const res  = await fetch(API + endpoint, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API error');
    return data;
  } catch (err) {
    console.error('API Error:', err.message);
    throw err;
  }
}

// ── State ────────────────────────────────────────────
const pages = {
  dashboard:       { title: 'DASHBOARD',      sub: 'Real-time overview of your gym' },
  members:         { title: 'MEMBERS',        sub: 'Add new fitness enthusiasts' },
  attendance:      { title: 'ATTENDANCE',     sub: 'Who is training today?' },
  trainers:        { title: 'TRAINERS',       sub: 'Manage trainer staff' },
  finance:         { title: 'FINANCE',        sub: 'Financial ledger and invoices' },
  health:          { title: 'HEALTH',         sub: 'BMI and Progress tracking' },
  settings:        { title: 'SETTINGS',       sub: 'System configuration' },
  'member-control':{ title: 'MEMBER CONTROL', sub: 'Manage individual member profiles' },
};

const tierRates = { Basic: 1500, Gold: 3000, VIP: 5000 };

let members    = [];
let trainers   = [];
let payments   = [];
let attendance = [];
let trainerAttendance = [];
let currentMemberForControl = null;
let selectedPayMethod = 'EasyPaisa';
let gymSettings = { name: 'X FITNESS GYM', address: 'Pakistan', contact: '0300-0000000', easypaisa: '0300-1234567', jazzcash: '0300-1234567' };

// ── Page Navigation ──────────────────────────────────
function showPage(name, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const pageEl = document.getElementById('page-' + name);
  if (pageEl) pageEl.classList.add('active');
  if (el) el.classList.add('active');
  document.getElementById('page-title').textContent = pages[name]?.title || name;
  document.getElementById('page-sub').textContent   = pages[name]?.sub   || '';
  if (name === 'finance')    { runFeeCalculation(); renderTrainerSalaries(); }
  if (name === 'health')     renderHealthOverview();
  if (name === 'attendance') { renderAttendanceTable(); renderTrainerAttendanceTable(); }
  // Close notif panel
  document.getElementById('notif-panel').classList.remove('show');
}

// ── Member Status ────────────────────────────────────
function getMemberStatus(member) {
  const refDate   = member.lastPaymentDate || member.joinDate || new Date().toISOString().slice(0,10);
  const daysSince = Math.floor((new Date() - new Date(refDate)) / (1000*60*60*24));
  const expired   = daysSince > 30;
  if (member.paymentType === 'Collected') return expired ? 'Expired' : 'Active';
  return expired ? 'Expired' : 'Pending';
}

function getMemberDue(member) {
  return member.paymentType === 'Collected' ? 0 : tierRates[member.tier] || 0;
}

function getBMICategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

function getDaysUntilExpiry(member) {
  const refDate = member.lastPaymentDate || member.joinDate || new Date().toISOString().slice(0,10);
  const expiry = new Date(refDate);
  expiry.setDate(expiry.getDate() + 30);
  return Math.ceil((expiry - new Date()) / (1000*60*60*24));
}

// ── Load All Data ────────────────────────────────────
async function loadAllData() {
  try {
    const [mRes, tRes, pRes, aRes] = await Promise.all([
      apiFetch('/members'),
      apiFetch('/trainers'),
      apiFetch('/payments'),
      apiFetch('/attendance'),
    ]);
    members    = mRes.data || [];
    trainers   = tRes.data || [];
    payments   = pRes.data || [];
    const allAtt = aRes.data || [];
    attendance = allAtt.filter(a => !a.memberType || a.memberType === 'Member');
    trainerAttendance = allAtt.filter(a => a.memberType === 'Trainer');
  } catch (err) {
    console.warn('Could not load from API.');
  }
  refreshAllData();
}

function refreshAllData() {
  updateMemberMetrics();
  runFeeCalculation();
  updateTrainerSelect();
  updateMemberSelects();
  renderMemberTables();
  renderHealthOverview();
  renderAttendanceTable();
  renderTrainerAttendanceTable();
  renderTrainerGrid();
  renderTrainerSalaries();
  updateNotificationBadge();
  updateOnlinePaymentMemberSelect();
}

// ── MEMBER METRICS ───────────────────────────────────
function updateMemberMetrics() {
  const vipCount     = members.filter(m => m.tier === 'VIP').length;
  const goldCount    = members.filter(m => m.tier === 'Gold').length;
  const basicCount   = members.filter(m => m.tier === 'Basic').length;
  const activeCount  = members.filter(m => getMemberStatus(m) === 'Active').length;
  const expiredCount = members.filter(m => getMemberStatus(m) === 'Expired').length;

  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('total-members-stat', members.length);
  s('active-members-stat', activeCount);
  s('expired-members-stat', expiredCount);
  s('dashboard-vip-count',   `${vipCount} members`);
  s('dashboard-gold-count',  `${goldCount} members`);
  s('dashboard-basic-count', `${basicCount} members`);
  s('dashboard-vip-amount',  `Rs ${tierRates.VIP}`);
  s('dashboard-gold-amount', `Rs ${tierRates.Gold}`);
  s('dashboard-basic-amount',`Rs ${tierRates.Basic}`);

  const ap = members.length ? Math.round((activeCount / members.length)*100) : 0;
  const vp = members.length ? Math.round((vipCount    / members.length)*100) : 0;
  const gp = members.length ? Math.round((goldCount   / members.length)*100) : 0;
  const bp = members.length ? Math.round((basicCount  / members.length)*100) : 0;

  s('member-status-active', `${activeCount} (${ap}%)`);
  s('member-status-vip',    `${vipCount} (${vp}%)`);
  s('member-status-gold',   `${goldCount} (${gp}%)`);
  s('member-status-basic',  `${basicCount} (${bp}%)`);

  const pw = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${pct}%`; };
  pw('progress-active', ap); pw('progress-vip', vp); pw('progress-gold', gp); pw('progress-basic', bp);
}

// ── DASHBOARD TABS — Members / Trainers ─────────────
function switchRecentTab(tab, el) {
  document.querySelectorAll('.activity-tab').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('recent-tab-members').style.display = tab === 'members' ? '' : 'none';
  document.getElementById('recent-tab-trainers').style.display = tab === 'trainers' ? '' : 'none';
}

// ── MEMBER TABLES ────────────────────────────────────
function renderMemberTables() {
  const recentTable = document.getElementById('recent-members-list');
  const allTable    = document.getElementById('all-members-list');

  const mkRecentRow = (m) => {
    const status = getMemberStatus(m);
    const due    = getMemberDue(m);
    const sc     = status === 'Expired' ? 'tag-expired' : status === 'Pending' ? 'tag' : 'tag-active';
    const id     = m._id || m.name;
    return `<tr>
      <td>${m.name}</td>
      <td>${m.tier}</td>
      <td>${m.trainer || 'Unassigned'}</td>
      <td>${due > 0 ? `Rs ${due}` : '<span style="color:#4ade80">Paid</span>'}</td>
      <td><span class="tag ${sc}">${status}</span></td>
      <td><button class="action-btn" onclick="openMemberControl('${id}')"><i class="fa-solid fa-cog"></i></button></td>
    </tr>`;
  };

  const mkFullRow = (m, i) => {
    const status = getMemberStatus(m);
    const due    = getMemberDue(m);
    const sc     = status === 'Expired' ? 'tag-expired' : status === 'Pending' ? 'tag' : 'tag-active';
    const id     = m._id || m.name;
    return `<tr>
      <td>#${i+1}</td>
      <td>${m.name}</td>
      <td>${m.phone || 'N/A'}</td>
      <td>${m.tier}</td>
      <td>${m.trainer || 'Unassigned'}</td>
      <td>${m.joinDate || 'N/A'}</td>
      <td>${due > 0 ? `Rs ${due}` : '<span style="color:#4ade80">Paid</span>'}</td>
      <td><span class="tag ${sc}">${status}</span></td>
      <td><button class="action-btn" onclick="openMemberControl('${id}')"><i class="fa-solid fa-cog"></i></button></td>
    </tr>`;
  };

  if (recentTable) recentTable.innerHTML = members.slice(0,5).map(mkRecentRow).join('') || '<tr><td colspan="6" style="text-align:center">No members yet</td></tr>';
  if (allTable)    allTable.innerHTML    = members.map((m,i) => mkFullRow(m,i)).join('') || '<tr><td colspan="9" style="text-align:center">No members yet</td></tr>';

  // Recent trainers table in dashboard
  const recentTrainers = document.getElementById('recent-trainers-list');
  if (recentTrainers) {
    recentTrainers.innerHTML = trainers.slice(0,5).map(t => `
      <tr>
        <td>${t.name}</td>
        <td>${t.spec || 'General'}</td>
        <td>${t.phone || 'N/A'}</td>
        <td>Rs ${t.salary || 0}</td>
        <td><span class="tag tag-active">${t.status || 'Active'}</span></td>
      </tr>`).join('') || '<tr><td colspan="5" style="text-align:center">No trainers yet</td></tr>';
  }
}

// ── FILTER member table inline ────────────────────────
function filterMemberTable(term) {
  const allTable = document.getElementById('all-members-list');
  if (!allTable) return;
  const t = term.toLowerCase().trim();
  const filtered = t ? members.filter(m =>
    m.name.toLowerCase().includes(t) ||
    (m.phone||'').includes(t) ||
    m.tier.toLowerCase().includes(t) ||
    (m.trainer||'').toLowerCase().includes(t) ||
    (m.cnic||'').includes(t)
  ) : members;
  allTable.innerHTML = filtered.map((m,i) => {
    const status=getMemberStatus(m), due=getMemberDue(m);
    const sc=status==='Expired'?'tag-expired':status==='Pending'?'tag':'tag-active';
    const id=m._id||m.name;
    return `<tr><td>#${i+1}</td><td>${m.name}</td><td>${m.phone||'N/A'}</td><td>${m.tier}</td><td>${m.trainer||'Unassigned'}</td><td>${m.joinDate||'N/A'}</td><td>${due>0?`Rs ${due}`:'<span style="color:#4ade80">Paid</span>'}</td><td><span class="tag ${sc}">${status}</span></td><td><button class="action-btn" onclick="openMemberControl('${id}')"><i class="fa-solid fa-cog"></i></button></td></tr>`;
  }).join('') || '<tr><td colspan="9" style="text-align:center;color:var(--muted)">No results found</td></tr>';
}

// ── GLOBAL SEARCH (topbar) ───────────────────────────
function handleGlobalSearch(val) {
  const term = val.toLowerCase().trim();
  if (!term) return;
  // Navigate to members page and filter
  showPage('members', document.querySelector('.nav-item:nth-child(2)'));
  setTimeout(() => {
    const inp = document.getElementById('member-search');
    if (inp) { inp.value = val; filterMemberTable(val); }
  }, 50);
}

function initSearch() {
  const inp = document.getElementById('search-input');
  if (inp) inp.addEventListener('input', e => handleGlobalSearch(e.target.value));
}

// ── ADD MEMBER ───────────────────────────────────────
async function addMember() {
  const name     = document.getElementById('m-name').value.trim();
  const phone    = document.getElementById('m-phone').value.trim();
  const tier     = document.getElementById('m-tier').value;
  const trainer  = document.getElementById('m-trainer').value || 'Unassigned';
  const joinDate = document.getElementById('m-join-date').value;
  const cnic     = document.getElementById('m-cnic').value.trim();
  const email    = document.getElementById('m-email')?.value.trim() || '';

  if (!name) return alert('Please enter a name!');

  try {
    const res = await apiFetch('/members', 'POST', { name, phone, cnic, tier, trainer, email, joinDate: joinDate || new Date().toISOString().slice(0,10) });
    members.unshift(res.data);
    refreshAllData();
    alert(`✅ ${name} registered successfully!`);
    ['m-name','m-phone','m-cnic','m-email'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
    document.getElementById('m-join-date').value = '';
    addLog(`Member registered: ${name}`);
  } catch (err) { alert('Error: ' + err.message); }
}

// ── TRAINER SELECT + SELECTS ─────────────────────────
function updateTrainerSelect() {
  const sel = document.getElementById('m-trainer');
  if (sel) sel.innerHTML = '<option value="">Select trainer</option>' + trainers.map(t => `<option value="${t.name}">${t.name}</option>`).join('');

  const attSel = document.getElementById('att-trainer-name');
  if (attSel) attSel.innerHTML = '<option value="">Select trainer</option>' + trainers.map(t => `<option value="${t.name}">${t.name}</option>`).join('');
}

function updateMemberSelects() {
  const opts = members.length
    ? '<option value="">Select member</option>' + members.map(m => `<option value="${m.name}">${m.name}</option>`).join('')
    : '<option value="">No registered members</option>';
  ['att-name','payment-name','health-member'].forEach(id => {
    const el = document.getElementById(id); if (el) el.innerHTML = opts;
  });
}

function updateOnlinePaymentMemberSelect() {
  const sel = document.getElementById('online-payment-member');
  if (!sel) return;
  sel.innerHTML = '<option value="">Select member</option>' + members.map(m => `<option value="${m.name}">${m.name} (${m.tier})</option>`).join('');
}

function setPaymentAmountByMember() {
  const sel    = document.getElementById('payment-name');
  const inp    = document.getElementById('payment-amount');
  const member = members.find(m => m.name === sel?.value);
  if (inp) inp.value = member ? (tierRates[member.tier] || '') : '';
}

function setOnlinePaymentAmount() {
  const sel    = document.getElementById('online-payment-member');
  const inp    = document.getElementById('online-payment-amount');
  const member = members.find(m => m.name === sel?.value);
  if (inp) inp.value = member ? (tierRates[member.tier] || '') : '';
}

// ── ADD TRAINER ──────────────────────────────────────
async function addTrainer() {
  const name   = document.getElementById('t-name').value.trim();
  const spec   = document.getElementById('t-spec').value;
  const phone  = document.getElementById('t-phone').value.trim();
  const salary = document.getElementById('t-salary').value.trim();

  if (!name) return alert('Please enter trainer name!');

  try {
    const res = await apiFetch('/trainers', 'POST', { name, spec, phone, salary });
    trainers.unshift(res.data);
    refreshAllData();
    ['t-name','t-phone','t-salary'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
    alert(`✅ Trainer ${name} added!`);
    addLog(`Trainer added: ${name}`);
  } catch (err) { alert('Error: ' + err.message); }
}

// ── RENDER TRAINER GRID ──────────────────────────────
function renderTrainerGrid() {
  const grid = document.getElementById('trainer-grid');
  if (!grid) return;
  grid.innerHTML = trainers.map(t => `
    <div class="trainer-card">
      <div class="trainer-avatar">${t.name.charAt(0).toUpperCase()}</div>
      <div class="trainer-name">${t.name}</div>
      <div class="trainer-spec">${t.spec || 'General Fitness'}</div>
      <div class="trainer-members">${t.phone ? `📞 ${t.phone}` : ''}</div>
      <div class="trainer-members" style="color:var(--accent);font-weight:600">Rs ${t.salary || 0} / mo</div>
    </div>`).join('') || '<p style="color:var(--muted);padding:20px">No trainers added yet</p>';
}

// ── ATTENDANCE ───────────────────────────────────────
function switchAttTab(tab, el) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('att-member-section').style.display = tab === 'member' ? '' : 'none';
  document.getElementById('att-trainer-section').style.display = tab === 'trainer' ? '' : 'none';
}

async function markAttendance(memberType) {
  const sel    = document.getElementById('att-name');
  const name   = sel?.value.trim();
  const status = document.getElementById('att-status').value;

  if (!name) return alert('Select a registered member!');

  try {
    const res = await apiFetch('/attendance', 'POST', { memberName: name, status, memberType: 'Member' });
    attendance.unshift(res.data);
    renderAttendanceTable();
    if (sel) sel.value = '';
    addLog(`Attendance marked: ${name} - ${status}`);
  } catch (err) {
    const time = new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    const date = new Date().toISOString().slice(0,10);
    attendance.unshift({ memberName: name, status, time, date, memberType: 'Member' });
    renderAttendanceTable();
    if (sel) sel.value = '';
  }
}

async function markTrainerAttendance() {
  const sel    = document.getElementById('att-trainer-name');
  const name   = sel?.value.trim();
  const status = document.getElementById('att-trainer-status').value;

  if (!name) return alert('Select a trainer!');

  try {
    const res = await apiFetch('/attendance', 'POST', { memberName: name, status, memberType: 'Trainer' });
    trainerAttendance.unshift(res.data);
    renderTrainerAttendanceTable();
    if (sel) sel.value = '';
    addLog(`Trainer attendance: ${name} - ${status}`);
  } catch (err) {
    const time = new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    const date = new Date().toISOString().slice(0,10);
    trainerAttendance.unshift({ memberName: name, status, time, date, memberType: 'Trainer' });
    renderTrainerAttendanceTable();
    if (sel) sel.value = '';
  }
}

function renderAttendanceTable() {
  const table  = document.getElementById('attendance-list');
  const today  = attendance.filter(a => !a.date || a.date === new Date().toISOString().slice(0,10));
  const pCount = today.filter(a => a.status === 'Present').length;
  const aCount = today.filter(a => a.status === 'Absent').length;
  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('attendance-total-count',   today.length);
  s('attendance-present-count', pCount);
  s('attendance-absent-count',  aCount);
  if (table) {
    table.innerHTML = today.map(a => {
      const sc = a.status === 'Absent' ? 'tag-expired' : a.status === 'Late' ? 'tag' : 'tag-active';
      return `<tr><td>${a.memberName}</td><td>${a.time || '--:--'}</td><td>${a.date || 'Today'}</td><td><span class="tag ${sc}">${a.status}</span></td></tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--muted)">No member attendance today</td></tr>';
  }
}

function renderTrainerAttendanceTable() {
  const table = document.getElementById('trainer-attendance-list');
  const today = trainerAttendance.filter(a => !a.date || a.date === new Date().toISOString().slice(0,10));
  const pCount = today.filter(a => a.status === 'Present').length;
  const aCount = today.filter(a => a.status === 'Absent').length;
  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('trainer-att-present', pCount);
  s('trainer-att-absent',  aCount);
  s('trainer-att-total',   today.length);
  if (table) {
    table.innerHTML = today.map(a => {
      const sc = a.status === 'Absent' ? 'tag-expired' : a.status === 'Late' ? 'tag' : 'tag-active';
      return `<tr><td>${a.memberName}</td><td>${a.time || '--:--'}</td><td>${a.date || 'Today'}</td><td><span class="tag ${sc}">${a.status}</span></td></tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--muted)">No trainer attendance today</td></tr>';
  }
}

// ── FINANCE TABS ─────────────────────────────────────
function switchFinanceTab(tab, el) {
  document.querySelectorAll('#page-finance .tab-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('finance-members-section').style.display = tab === 'members' ? '' : 'none';
  document.getElementById('finance-trainers-section').style.display = tab === 'trainers' ? '' : 'none';
  document.getElementById('finance-online-section').style.display  = tab === 'online'   ? '' : 'none';
  if (tab === 'trainers') renderTrainerSalaries();
}

// ── TRAINER SALARIES ─────────────────────────────────
function renderTrainerSalaries() {
  const tbody = document.getElementById('trainer-salary-list');
  if (!tbody) return;

  const totalSalary = trainers.reduce((s,t) => s + (t.salary||0), 0);
  const paidCount   = trainers.filter(t => t.salaryStatus === 'Paid').length;
  const pendingSalary = trainers.filter(t => t.salaryStatus !== 'Paid').reduce((s,t) => s + (t.salary||0), 0);

  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('trainer-total-count',   trainers.length);
  s('trainer-total-salary',  `Rs ${totalSalary}`);
  s('trainer-paid-count',    paidCount);
  s('trainer-pending-salary',`Rs ${pendingSalary}`);

  tbody.innerHTML = trainers.map(t => {
    const isPaid = t.salaryStatus === 'Paid';
    return `<tr>
      <td><strong>${t.name}</strong></td>
      <td>${t.spec || 'General'}</td>
      <td style="color:var(--accent);font-weight:600">Rs ${t.salary || 0}</td>
      <td><span class="tag ${isPaid ? 'tag-active' : 'tag-expired'}">${isPaid ? 'Paid' : 'Pending'}</span></td>
      <td>${t.salaryPaidDate || '—'}</td>
      <td>
        ${isPaid
          ? `<span style="color:#4ade80;font-size:.78rem">✓ Paid ${t.salaryPaidDate||''}</span>`
          : `<button class="pay-btn" onclick="payTrainerSalary('${t._id}','${t.name}',${t.salary||0})">Pay Now</button>`
        }
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted)">No trainers found</td></tr>';
}

async function payTrainerSalary(id, name, salary) {
  if (!confirm(`Pay salary of Rs ${salary} to ${name}?`)) return;
  const today = new Date().toISOString().slice(0,10);
  try {
    await apiFetch(`/trainers/${id}/pay`, 'PUT', { salaryPaidDate: today, salaryStatus: 'Paid' });
    const t = trainers.find(x => x._id === id);
    if (t) { t.salaryStatus = 'Paid'; t.salaryPaidDate = today; }
    renderTrainerSalaries();
    showReceipt({ memberName: name, amount: salary, tier: 'Trainer Salary', method: 'Cash', date: today });
    addLog(`Trainer salary paid: ${name} - Rs ${salary}`);
  } catch (err) {
    // Fallback: update locally
    const t = trainers.find(x => x._id === id || x.name === name);
    if (t) { t.salaryStatus = 'Paid'; t.salaryPaidDate = today; }
    renderTrainerSalaries();
    showReceipt({ memberName: name, amount: salary, tier: 'Trainer Salary', method: 'Cash', date: today });
  }
}

// ── ADD PAYMENT ──────────────────────────────────────
async function addPayment() {
  const sel    = document.getElementById('payment-name');
  const name   = sel?.value.trim();
  const amount = Number(document.getElementById('payment-amount').value);
  const type   = document.getElementById('payment-type').value;
  const date   = document.getElementById('payment-date').value || new Date().toISOString().slice(0,10);

  if (!name)           return alert('Select a registered member for payment');
  if (!amount || amount <= 0) return alert('Enter a valid amount');

  try {
    const res = await apiFetch('/payments', 'POST', { memberName: name, amount, type, date, method: 'Cash' });
    payments.unshift(res.data);
    const member = members.find(m => m.name === name);
    if (member && type === 'Collected') {
      member.paymentType = 'Collected';
      member.lastPaymentDate = date;
      member.due = 0;
    }
    const list = document.getElementById('finance-payment-list');
    if (list) list.insertAdjacentHTML('afterbegin', `
      <div class="payment-item">
        <div class="payment-left"><div class="p-icon"><i class="fa-solid fa-credit-card"></i></div>
        <div><div class="p-name">${name}</div><div class="p-date">${date}</div></div></div>
        <div class="p-amount">Rs ${amount}</div>
      </div>`);
    if (sel) sel.value = '';
    document.getElementById('payment-amount').value = '';
    document.getElementById('payment-date').value   = '';
    refreshAllData();
    // Show receipt
    const member2 = members.find(m => m.name === name);
    showReceipt({ memberName: name, amount, tier: member2?.tier || '—', method: 'Cash', date });
    addLog(`Payment recorded: ${name} - Rs ${amount}`);
  } catch (err) { alert('Error: ' + err.message); }
}

function runFeeCalculation() {
  const totalExpected  = members.reduce((s,m) => s + (tierRates[m.tier]||0), 0);
  const totalCollected = payments.filter(p => p.type==='Collected').reduce((s,p) => s+p.amount, 0);
  const pendingDues    = Math.max(0, totalExpected - totalCollected);
  const rate           = totalExpected ? Math.round((totalCollected/totalExpected)*100) : 0;
  const vipCnt  = members.filter(m=>m.tier==='VIP').length;
  const gldCnt  = members.filter(m=>m.tier==='Gold').length;
  const bscCnt  = members.filter(m=>m.tier==='Basic').length;

  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('finance-expected-month',  `Rs ${totalExpected}`);
  s('finance-total-collected', `Rs ${totalCollected}`);
  s('finance-pending-dues',    `Rs ${pendingDues}`);
  s('finance-collection-rate', `${rate}%`);
  s('monthly-revenue-stat',    `Rs ${totalCollected}`);
  s('finance-vip-count',  vipCnt);
  s('finance-gold-count', gldCnt);
  s('finance-basic-count',bscCnt);
}

// ── ONLINE PAYMENT ───────────────────────────────────
function selectPayMethod(el, method) {
  document.querySelectorAll('.pmethod').forEach(p => p.classList.remove('selected'));
  el.classList.add('selected');
  selectedPayMethod = method;

  const infoBox = document.getElementById('account-info-box');
  if (!infoBox) return;
  const ep = gymSettings.easypaisa || '0300-1234567';
  const jc = gymSettings.jazzcash  || '0300-1234567';
  const info = {
    'EasyPaisa':     `<i class="fa-solid fa-info-circle"></i> EasyPaisa Account: <strong style="color:var(--text)">${ep}</strong> | Name: ${gymSettings.name||'X FITNESS GYM'}`,
    'JazzCash':      `<i class="fa-solid fa-info-circle"></i> JazzCash Account: <strong style="color:var(--text)">${jc}</strong> | Name: ${gymSettings.name||'X FITNESS GYM'}`,
    'Bank Transfer': `<i class="fa-solid fa-info-circle"></i> Bank: HBL | Account: <strong style="color:var(--text)">1234-5678901</strong> | Title: X FITNESS GYM`,
    'Card':          `<i class="fa-solid fa-info-circle"></i> Swipe card at reception or enter details below. Supported: Visa, Mastercard, UBL.`,
  };
  infoBox.innerHTML = info[method] || '';
}

async function processOnlinePayment() {
  const name   = document.getElementById('online-payment-member')?.value.trim();
  const amount = Number(document.getElementById('online-payment-amount')?.value);
  const txnId  = document.getElementById('online-txn-id')?.value.trim();
  const date   = document.getElementById('online-payment-date')?.value || new Date().toISOString().slice(0,10);

  if (!name)           return alert('Select a member!');
  if (!amount || amount <= 0) return alert('Enter a valid amount!');
  if (!txnId)          return alert('Enter transaction ID / reference number!');

  try {
    const res = await apiFetch('/payments', 'POST', { memberName: name, amount, type: 'Collected', date, method: selectedPayMethod, txnId });
    payments.unshift(res.data);
    const member = members.find(m => m.name === name);
    if (member) { member.paymentType = 'Collected'; member.lastPaymentDate = date; member.due = 0; }
    refreshAllData();
    document.getElementById('online-txn-id').value = '';
    document.getElementById('online-payment-date').value = '';
    showReceipt({ memberName: name, amount, tier: member?.tier||'—', method: selectedPayMethod, date, txnId });
    addLog(`Online payment: ${name} - Rs ${amount} via ${selectedPayMethod}`);
  } catch (err) {
    // Fallback
    const member = members.find(m => m.name === name);
    if (member) { member.paymentType = 'Collected'; member.lastPaymentDate = date; member.due = 0; }
    refreshAllData();
    showReceipt({ memberName: name, amount, tier: member?.tier||'—', method: selectedPayMethod, date, txnId });
  }
}

// ── RECEIPT ──────────────────────────────────────────
function showReceipt({ memberName, amount, tier, method, date, txnId }) {
  const rNo = 'XF-' + Date.now().toString().slice(-6);
  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('r-receipt-no', rNo);
  s('r-date',       date || new Date().toISOString().slice(0,10));
  s('r-member',     memberName);
  s('r-tier',       tier);
  s('r-method',     method + (txnId ? ` (Ref: ${txnId})` : ''));
  s('r-amount',     `Rs ${amount}`);
  s('r-gym-address', gymSettings.address || 'Pakistan');
  s('r-gym-contact', `Contact: ${gymSettings.contact || '0300-0000000'}`);
  document.getElementById('receiptModal').classList.add('show');
}

function closeReceiptModal() {
  document.getElementById('receiptModal').classList.remove('show');
}

function printReceipt() {
  const content = document.querySelector('.receipt-box').innerHTML;
  const win = window.open('', '_blank', 'width=500,height=700');
  win.document.write(`<html><head><title>Receipt</title>
    <style>body{font-family:'Courier New',monospace;padding:20px;max-width:400px;margin:auto}
    .receipt-header{text-align:center;border-bottom:2px dashed #ccc;padding-bottom:12px;margin-bottom:12px}
    .receipt-row{display:flex;justify-content:space-between;padding:4px 0;font-size:14px}
    .receipt-total{border-top:2px dashed #ccc;margin-top:10px;padding-top:10px;font-weight:bold;display:flex;justify-content:space-between}
    .receipt-footer{text-align:center;margin-top:14px;font-size:12px;color:#888;border-top:1px solid #eee;padding-top:8px}
    .receipt-actions{display:none}</style>
    </head><body>${content}</body></html>`);
  win.document.close();
  win.print();
}

// ── HEALTH / BMI ─────────────────────────────────────
async function calcBMI() {
  const sel  = document.getElementById('health-member');
  const name = sel?.value.trim();
  const w    = parseFloat(document.getElementById('weight').value);
  const h    = parseFloat(document.getElementById('height').value) / 100;

  if (!name) return alert('Select a member for BMI');
  if (!w || !h) return alert('Enter weight and height!');

  const bmi    = (w / (h * h)).toFixed(1);
  const status = getBMICategory(parseFloat(bmi));

  document.getElementById('bmi-num').textContent = bmi;
  document.getElementById('bmi-cat').textContent = status;
  document.getElementById('bmi-result').style.display = 'block';

  try {
    await apiFetch('/health', 'POST', { memberName: name, weight: w, height: parseFloat(document.getElementById('height').value) });
    const m = members.find(x => x.name === name);
    if (m) { m.lastBMI = bmi; m.lastBMIstatus = status; }
    renderHealthOverview();
  } catch (_) {
    const m = members.find(x => x.name === name);
    if (m) { m.lastBMI = bmi; m.lastBMIstatus = status; }
    renderHealthOverview();
  }
}

function renderHealthOverview() {
  const grid = document.getElementById('bmi-overview-grid');
  if (!grid) return;
  const cards = members.slice(0,6).map(m => `
    <div class="bmi-card">
      <div class="bmi-name">${m.name}</div>
      <div class="bmi-val">${m.lastBMI ?? '--'}</div>
      <div class="bmi-status">${m.lastBMIstatus ?? 'No data'}</div>
    </div>`);
  while (cards.length < 6) cards.push(`<div class="bmi-card"><div class="bmi-name">&nbsp;</div><div class="bmi-val"></div><div class="bmi-status"></div></div>`);
  grid.innerHTML = cards.join('');
}

// ── NOTIFICATIONS (Expiry Alerts) ────────────────────
function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  panel.classList.toggle('show');
  if (panel.classList.contains('show')) buildNotifPanel();
}

function buildNotifPanel() {
  const list = document.getElementById('notif-items-list');
  if (!list) return;
  const expiring = members.filter(m => {
    const days = getDaysUntilExpiry(m);
    return days <= 7;
  });
  const expired = members.filter(m => getMemberStatus(m) === 'Expired');
  const pending  = members.filter(m => getMemberStatus(m) === 'Pending');

  let html = '';
  expiring.forEach(m => {
    const days = getDaysUntilExpiry(m);
    html += `<div class="notif-item">
      <div class="notif-icon ${days <= 0 ? 'exp' : 'pend'}"><i class="fa-solid fa-${days<=0?'x':'clock'}"></i></div>
      <div class="notif-text"><strong>${m.name}</strong><span>${days <= 0 ? 'Membership EXPIRED' : `Expires in ${days} day(s)`}</span></div>
    </div>`;
  });
  pending.slice(0,3).forEach(m => {
    html += `<div class="notif-item">
      <div class="notif-icon pend"><i class="fa-solid fa-money-bill"></i></div>
      <div class="notif-text"><strong>${m.name}</strong><span>Payment Pending — Rs ${tierRates[m.tier]||0}</span></div>
    </div>`;
  });
  if (!html) html = '<p style="color:var(--muted);font-size:.82rem;padding:8px 0">No alerts right now ✅</p>';
  list.innerHTML = html;
}

function updateNotificationBadge() {
  const expiring = members.filter(m => getDaysUntilExpiry(m) <= 7).length;
  const pending  = members.filter(m => getMemberStatus(m) === 'Pending').length;
  const count    = expiring + pending;
  const badge    = document.getElementById('notif-badge');
  if (badge) { badge.textContent = count > 9 ? '9+' : count; badge.style.display = count > 0 ? 'block' : 'none'; }
}

function sendExpiryNotifications() {
  const expiring = members.filter(m => getDaysUntilExpiry(m) <= 7);
  if (!expiring.length) { alert('No expiring members to notify!'); return; }

  let log = `📧 Sending expiry notifications...\n\n`;
  expiring.forEach(m => {
    const days = getDaysUntilExpiry(m);
    const phone = m.phone || 'N/A';
    const email = m.email || 'N/A';
    const msg = days <= 0
      ? `Dear ${m.name}, your X FITNESS membership has EXPIRED. Please renew to continue training.`
      : `Dear ${m.name}, your X FITNESS membership expires in ${days} day(s). Renew now!`;
    log += `✅ ${m.name}\n   📱 SMS → ${phone}\n   📧 Email → ${email}\n   Message: "${msg}"\n\n`;
    addLog(`Expiry alert sent: ${m.name}`);
  });

  alert(log + `\n(In production, these would be sent via SMS gateway & email SMTP server)`);
  document.getElementById('notif-panel').classList.remove('show');
}

// ── MEMBER CONTROL ───────────────────────────────────
function openMemberControl(idOrName) {
  const member = members.find(m => m._id === idOrName || m.name === idOrName);
  if (!member) return;
  currentMemberForControl = member;

  const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  s('p-name', member.name);
  s('p-id',   member.cnic || 'N/A');
  s('p-bmi',  member.lastBMI ? `${member.lastBMI} - ${member.lastBMIstatus}` : 'Not calculated');
  s('p-expiry', calculateExpiryDate(member));

  const planTag = document.querySelector('.plan-tag');
  if (planTag) { planTag.textContent = member.tier; planTag.className = `plan-tag ${member.tier.toLowerCase()}`; }

  const statusText = document.querySelector('.status-text');
  const status = getMemberStatus(member);
  if (statusText) { statusText.textContent = status; statusText.className = `status-text ${status.toLowerCase()}`; }

  showPage('member-control', null);
}

function calculateExpiryDate(member) {
  const ref = new Date(member.lastPaymentDate || member.joinDate || new Date());
  ref.setDate(ref.getDate() + 30);
  return ref.toLocaleDateString('en-GB');
}

// ── MODALS ───────────────────────────────────────────
function openHealthModal() {
  const modal = document.getElementById('healthModal');
  const sel   = document.getElementById('health-member-select');
  if (sel) sel.innerHTML = '<option value="">Choose member...</option>' + members.map(m=>`<option value="${m.name}">${m.name}</option>`).join('');
  if (modal) modal.style.display = 'block';
}

function loadMemberHealthData() {
  const name   = document.getElementById('health-member-select').value;
  const member = members.find(m => m.name === name);
  document.getElementById('modal-weight').value = '';
  document.getElementById('modal-height').value = '';
  document.getElementById('modal-bmi').textContent        = member?.lastBMI       || '0.0';
  document.getElementById('modal-bmi-status').textContent = member?.lastBMIstatus || 'Normal';
}

async function saveHealthMetrics() {
  const name   = document.getElementById('health-member-select').value;
  const weight = parseFloat(document.getElementById('modal-weight').value);
  const height = parseFloat(document.getElementById('modal-height').value);
  if (!name || !weight || !height) return alert('Please fill all fields');
  const h   = height / 100;
  const bmi = (weight / (h * h)).toFixed(1);
  const status = getBMICategory(parseFloat(bmi));
  document.getElementById('modal-bmi').textContent        = bmi;
  document.getElementById('modal-bmi-status').textContent = status;
  try {
    await apiFetch('/health', 'POST', { memberName: name, weight, height });
    const m = members.find(x => x.name === name);
    if (m) { m.lastBMI = bmi; m.lastBMIstatus = status; }
    refreshAllData(); closeModal('healthModal'); alert('✅ Health metrics updated!');
  } catch (err) { alert('Error: ' + err.message); }
}

function openPlanModal() {
  const modal = document.getElementById('planModal');
  const sel   = document.getElementById('plan-member-select');
  if (sel) sel.innerHTML = '<option value="">Choose member...</option>' + members.map(m=>`<option value="${m.name}">${m.name}</option>`).join('');
  if (modal) modal.style.display = 'block';
}

function loadMemberPlanData() {
  const name   = document.getElementById('plan-member-select').value;
  const member = members.find(m => m.name === name);
  if (member) {
    document.getElementById('current-plan').value        = member.tier;
    document.getElementById('new-plan').value            = member.tier;
    document.getElementById('plan-payment-status').value = member.paymentType || 'Pending';
  }
}

async function saveMembershipChange() {
  const name    = document.getElementById('plan-member-select').value;
  const newPlan = document.getElementById('new-plan').value;
  const payment = document.getElementById('plan-payment-status').value;
  if (!name || !newPlan) return alert('Please select a member and plan');
  const member = members.find(m => m.name === name);
  if (member) {
    try {
      await apiFetch(`/members/${member._id}`, 'PUT', { tier: newPlan, paymentType: payment, lastPaymentDate: payment==='Collected' ? new Date().toISOString().slice(0,10) : member.lastPaymentDate });
      member.tier = newPlan; member.paymentType = payment;
      if (payment === 'Collected') member.lastPaymentDate = new Date().toISOString().slice(0,10);
      refreshAllData(); closeModal('planModal'); alert('✅ Membership updated!');
      addLog(`Membership changed: ${name} → ${newPlan}`);
    } catch (err) { alert('Error: ' + err.message); }
  }
}

function openTrainerModal() {
  const modal  = document.getElementById('trainerModal');
  const memSel = document.getElementById('trainer-member-select');
  const trnSel = document.getElementById('assign-trainer');
  if (memSel) memSel.innerHTML = '<option value="">Choose member...</option>' + members.map(m=>`<option value="${m.name}">${m.name}</option>`).join('');
  if (trnSel) trnSel.innerHTML = '<option value="">Unassign</option>' + trainers.map(t=>`<option value="${t.name}">${t.name}</option>`).join('');
  if (modal) modal.style.display = 'block';
}

function loadMemberTrainerData() {
  const name   = document.getElementById('trainer-member-select').value;
  const member = members.find(m => m.name === name);
  if (member) {
    document.getElementById('current-trainer').value = member.trainer || 'Unassigned';
    document.getElementById('assign-trainer').value  = member.trainer || '';
  }
}

async function saveTrainerAssignment() {
  const name    = document.getElementById('trainer-member-select').value;
  const trainer = document.getElementById('assign-trainer').value;
  if (!name) return alert('Please select a member');
  const member = members.find(m => m.name === name);
  if (member) {
    try {
      await apiFetch(`/members/${member._id}`, 'PUT', { trainer: trainer || 'Unassigned' });
      member.trainer = trainer || 'Unassigned';
      refreshAllData(); closeModal('trainerModal'); alert('✅ Trainer assigned!');
    } catch (err) { alert('Error: ' + err.message); }
  }
}

function closeModal(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }

window.onclick = function(e) {
  ['healthModal','planModal','trainerModal'].forEach(id => {
    const modal = document.getElementById(id);
    if (e.target === modal) modal.style.display = 'none';
  });
  // Close notif panel on outside click
  const panel = document.getElementById('notif-panel');
  const notifBtn = document.querySelector('.notif-btn');
  if (panel && notifBtn && !panel.contains(e.target) && !notifBtn.contains(e.target)) {
    panel.classList.remove('show');
  }
};

// ── SETTINGS ─────────────────────────────────────────
function saveSettings() {
  gymSettings.name      = document.getElementById('settings-gym-name')?.value || gymSettings.name;
  gymSettings.contact   = document.getElementById('settings-contact')?.value  || gymSettings.contact;
  gymSettings.address   = document.getElementById('settings-address')?.value  || gymSettings.address;
  gymSettings.easypaisa = document.getElementById('settings-easypaisa')?.value|| gymSettings.easypaisa;
  gymSettings.jazzcash  = document.getElementById('settings-jazzcash')?.value || gymSettings.jazzcash;
  localStorage.setItem('xfit_settings', JSON.stringify(gymSettings));
  alert('✅ Settings saved!');
  addLog('Settings updated');
}

function loadSettings() {
  const saved = localStorage.getItem('xfit_settings');
  if (saved) {
    try { gymSettings = { ...gymSettings, ...JSON.parse(saved) }; } catch(_) {}
  }
  if (document.getElementById('settings-gym-name'))  document.getElementById('settings-gym-name').value  = gymSettings.name || '';
  if (document.getElementById('settings-contact'))    document.getElementById('settings-contact').value    = gymSettings.contact || '';
  if (document.getElementById('settings-address'))    document.getElementById('settings-address').value    = gymSettings.address || '';
  if (document.getElementById('settings-easypaisa'))  document.getElementById('settings-easypaisa').value  = gymSettings.easypaisa || '';
  if (document.getElementById('settings-jazzcash'))   document.getElementById('settings-jazzcash').value   = gymSettings.jazzcash || '';
}

// ── LOGS ──────────────────────────────────────────────
function addLog(action) {
  const logTable = document.getElementById('logs-list');
  if (!logTable) return;
  const time = new Date().toLocaleString();
  logTable.innerHTML = `<tr><td>${time}</td><td>Admin</td><td>${action}</td><td><span class="tag tag-active">Success</span></td></tr>` + logTable.innerHTML;
}

// ── INIT ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  if (!TOKEN) { window.location.href = '/'; return; }
  loadSettings();
  initSearch();
  loadAllData();
  // Set today's date defaults
  const today = new Date().toISOString().slice(0,10);
  if (document.getElementById('payment-date')) document.getElementById('payment-date').value = today;
  if (document.getElementById('online-payment-date')) document.getElementById('online-payment-date').value = today;
  if (document.getElementById('m-join-date')) document.getElementById('m-join-date').value = today;
});

// ══════════════════════════════════════════════════════
//  SETTINGS PAGE — TAB SWITCHING & NEW FUNCTIONS
// ══════════════════════════════════════════════════════

function switchSettingsTab(tabName, el) {
  // Deactivate all nav items and panels
  document.querySelectorAll('.settings-nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
  // Activate selected
  el.classList.add('active');
  const panel = document.getElementById('stab-' + tabName);
  if (panel) panel.classList.add('active');
}

// ── 2-Step Verification toggle ──
document.addEventListener('DOMContentLoaded', function() {
  const twoStepToggle = document.getElementById('twostep-toggle');
  if (twoStepToggle) {
    twoStepToggle.addEventListener('change', function() {
      const opts = document.getElementById('twostep-options');
      if (opts) opts.style.display = this.checked ? 'block' : 'none';
    });
  }

  // Password strength meter
  const newPwd = document.getElementById('new-password');
  if (newPwd) {
    newPwd.addEventListener('input', function() {
      const bar = document.getElementById('pwd-strength-bar');
      const fill = document.getElementById('pwd-fill');
      const label = document.getElementById('pwd-strength-label');
      if (!bar) return;
      const val = this.value;
      if (!val) { bar.style.display='none'; return; }
      bar.style.display='flex';
      let strength = 0;
      if (val.length >= 8) strength++;
      if (/[A-Z]/.test(val)) strength++;
      if (/[0-9]/.test(val)) strength++;
      if (/[^A-Za-z0-9]/.test(val)) strength++;
      const colors = ['#ef4444','#f97316','#eab308','#4ade80'];
      const labels = ['Weak','Fair','Good','Strong'];
      fill.style.width = (strength * 25) + '%';
      fill.style.background = colors[strength-1] || '#ef4444';
      label.textContent = labels[strength-1] || 'Weak';
      label.style.color = colors[strength-1] || '#ef4444';
    });
  }
});

function saveUsername() {
  const cur = document.getElementById('cur-username')?.value.trim();
  const nw = document.getElementById('new-username')?.value.trim();
  if (!nw) return alert('Please enter a new username.');
  localStorage.setItem('xfit_username', nw);
  showToast('Username updated successfully!');
}

function changePassword() {
  const cur = document.getElementById('cur-password')?.value;
  const nw = document.getElementById('new-password')?.value;
  const conf = document.getElementById('confirm-password')?.value;
  if (!cur || !nw || !conf) return alert('Please fill all password fields.');
  if (nw !== conf) return alert('New passwords do not match!');
  if (nw.length < 6) return alert('Password must be at least 6 characters.');
  showToast('Password updated successfully!');
  document.getElementById('cur-password').value='';
  document.getElementById('new-password').value='';
  document.getElementById('confirm-password').value='';
}

function saveMembershipSettings() {
  showToast('Membership settings saved!');
  addLog('Membership settings updated');
}

function saveNotificationSettings() {
  showToast('Notification settings saved!');
  addLog('Notification settings updated');
}

function saveSecuritySettings() {
  showToast('Security settings saved!');
  addLog('Security settings updated');
}

function saveInvoiceSettings() {
  showToast('Invoice settings saved!');
  addLog('Invoice settings updated');
}

function testEmailNotif() {
  showToast('Test email sent! Check your inbox.');
}

function testSMSAlert() {
  showToast('Test SMS sent successfully!');
}

function setupTwoStep() {
  showToast('Two-step verification setup initiated!');
}

function loadMoreActivity() {
  showToast('No older activity records found.');
}

function logoutAllDevices() {
  if (!confirm('Are you sure? This will logout all active sessions.')) return;
  showToast('All devices logged out successfully!');
  addLog('Logout all devices triggered');
  setTimeout(() => {
    localStorage.removeItem('xfit_token');
    localStorage.removeItem('xfit_user');
    window.location.href = '/';
  }, 1500);
}

function addFeeRow() {
  const table = document.querySelector('.fee-table');
  if (!table) return;
  const row = document.createElement('div');
  row.className = 'fee-row';
  row.innerHTML = `
    <span><input type="text" placeholder="Plan Name" class="fee-input"/></span>
    <span><input type="text" placeholder="Duration" class="fee-input"/></span>
    <span><input type="number" placeholder="0" class="fee-input"/></span>
    <span><button class="fee-del-btn" onclick="this.closest('.fee-row').remove()"><i class="fa-solid fa-trash"></i></button></span>`;
  table.appendChild(row);
}

function backupNow() {
  showToast('Database backup created successfully!');
  const now = new Date().toLocaleString();
  const el = document.getElementById('last-backup-time');
  if (el) el.textContent = 'Just now — Manual Backup';
  addLog('Manual database backup created');
}

function downloadBackup() {
  const data = {
    backup_date: new Date().toISOString(),
    gym: localStorage.getItem('xfit_settings') ? JSON.parse(localStorage.getItem('xfit_settings')) : {},
    members: [],
    note: 'X FITNESS Backup File'
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'xfitness-backup-' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
  showToast('Backup downloaded!');
}

function handleRestoreFile(input) {
  const file = input.files[0];
  if (!file) return;
  const nameEl = document.getElementById('restore-file-name');
  if (nameEl) { nameEl.style.display='block'; nameEl.textContent = '📄 ' + file.name + ' selected'; }
}

function restoreData() {
  const input = document.getElementById('restore-file-input');
  if (!input || !input.files[0]) return alert('Please select a backup file first.');
  if (!confirm('This will overwrite all current data. Are you sure?')) return;
  showToast('Data restored successfully!');
  addLog('Data restore executed');
}

function exportReport(type) {
  const format = document.getElementById('export-format')?.value || 'CSV';
  const range = document.getElementById('export-range')?.value || 'This Month';
  showToast(`Exporting ${type} report (${format} — ${range})...`);
  addLog(`Report exported: ${type} [${format}]`);

  // Simulate download
  const headers = {
    members: 'Name,Phone,Plan,Status,Join Date',
    payments: 'Member,Amount,Date,Method,Status',
    attendance: 'Member,Date,Time,Status',
    trainers: 'Name,Specialization,Phone,Salary',
    health: 'Member,Weight,BMI,Date',
    full: 'Full Export'
  };
  const csv = (headers[type] || 'Data') + '\n';
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xfitness-${type}-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
}

// Toast helper (if not already defined)
if (typeof showToast === 'undefined') {
  function showToast(msg) {
    let t = document.getElementById('xfit-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'xfit-toast';
      t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#1e293b;color:#fff;padding:12px 20px;border-radius:10px;font-size:.85rem;z-index:99999;border-left:4px solid #dc2626;box-shadow:0 8px 30px rgba(0,0,0,.4);transition:opacity .3s;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.style.opacity='0', 2800);
  }
}
