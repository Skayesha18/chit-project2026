// No login token needed anymore
const api = async (path, method = 'GET', body = null) => {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : null,
  });
  return res.json();
};

const fmt = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const $ = id => document.getElementById(id);
const app = $('app');
let state = { view: 'dashboard', param: null, activeMonth: 1, currentMember: null };

function getMonthName(startDateStr, monthNum) {
  if (!startDateStr) return `Month ${monthNum}`;
  const start = new Date(startDateStr);
  if (isNaN(start)) return `Month ${monthNum}`;
  const d = new Date(start.getFullYear(), start.getMonth() + (monthNum - 1), 1);
  return d.toLocaleString('default', { month: 'long', year: 'numeric' });
}

function nav(view, param) { 
  state.view = view; 
  state.param = param; 
  if(view === 'detail') { state.activeMonth = 1; }
  render(); 
}

const primaryBtn = "bg-[#C9A227] hover:bg-[#b08f20] text-white font-bold rounded-lg transition shadow-sm";
const cardClass = "bg-[#FFFDF5] rounded-xl shadow-sm border border-[#E8D9A6] p-5";

function sidebar() {
  const items = [
    ['dashboard', 'Main Dashboard'],
    ['search', 'Global Member Search'],
    ['add', 'Add New Chit'],
    ['reports', 'Global Reports'],
  ];
  return `
  <header class="md:hidden bg-white border-b border-[#E8D9A6] text-[#C9A227] flex items-center justify-between p-3 sticky top-0 z-50 shadow-sm">
    <div class="flex items-center gap-2">
      <img src="logo.jpg" alt="Logo" class="w-10 h-10 object-cover rounded-full border border-[#C9A227]" onerror="this.src='https://via.placeholder.com/150?text=MC'"/>
      <div>
        <h2 class="text-lg font-extrabold tracking-wider">MADINA</h2>
        <p class="text-[9px] text-[#C9A227] tracking-widest">CHITS</p>
      </div>
    </div>
    <button onclick="document.getElementById('mobileMenu').classList.toggle('hidden')" class="text-[#C9A227] focus:outline-none p-2">
      <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
    </button>
  </header>

  <div id="mobileMenu" class="hidden md:hidden bg-white text-[#292929] p-4 absolute w-full z-40 shadow-lg border-b border-[#E8D9A6]">
    ${items.map(([v, l]) => `
      <button onclick="nav('${v}'); document.getElementById('mobileMenu').classList.add('hidden')" class="block w-full text-left px-4 py-3 rounded-lg mb-1 hover:bg-[#FFFDF5] ${state.view === v ? 'bg-[#FFFDF5] text-[#C9A227] font-bold border-l-4 border-[#C9A227]' : ''}">${l}</button>
    `).join('')}
  </div>

  <aside class="hidden md:flex w-64 bg-white border-r border-[#E8D9A6] text-[#292929] min-h-screen flex-col p-4 fixed shadow-sm z-50">
    <div class="flex items-center gap-3 mb-8 px-2">
      <img src="logo.jpg" alt="Logo" class="w-12 h-12 object-cover rounded-full border-2 border-[#C9A227] shadow-md" onerror="this.src='https://via.placeholder.com/150?text=MC'"/>
      <div>
        <h2 class="text-xl font-extrabold text-[#C9A227] tracking-wider leading-tight">MADINA</h2>
        <p class="text-[10px] text-[#292929] font-semibold tracking-widest">CHITS</p>
      </div>
    </div>
    ${items.map(([v, l]) => `
      <button onclick="nav('${v}')" class="text-left px-4 py-3 rounded-lg mb-1 hover:bg-[#FFFDF5] transition ${state.view === v ? 'bg-[#FFFDF5] text-[#C9A227] font-bold border-l-4 border-[#C9A227]' : 'text-slate-600 hover:text-[#C9A227]'}">${l}</button>
    `).join('')}
  </aside>`;
}

function render() {
  switch (state.view) {
    case 'dashboard': return renderDashboard();
    case 'add': return renderAddForm();
    case 'detail': return renderDetail(state.param);
    case 'search': return renderGlobalSearch();
    case 'memberProfile': return renderMemberProfile(state.param);
    case 'reports': return renderReports();
  }
}

async function renderDashboard() {
  const d = await api('/chits');
  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 bg-[#FFFFFF] min-h-screen">
      <div class="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#C9A227]">MADINA CHITS</h1>
          <p class="text-sm text-slate-500">${new Date().toDateString()}</p>
        </div>
        <button onclick="nav('add')" class="${primaryBtn} px-4 py-2 w-full md:w-auto">+ Add New Chit</button>
      </div>
      
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${d.map(c => `
          <div class="${cardClass} hover:shadow-md transition">
            <div class="flex justify-between items-start mb-3 cursor-pointer" onclick="nav('detail', ${c.id})">
              <h3 class="font-bold text-lg text-[#C9A227] truncate pr-2">${c.name}</h3>
              <span class="text-xs px-2 py-1 rounded-full border border-green-500 text-green-600 bg-green-50">${c.status}</span>
            </div>
            <div class="space-y-1 text-sm text-slate-600 cursor-pointer" onclick="nav('detail', ${c.id})">
              <p>Total Value: <b class="text-[#292929]">${fmt(c.total_value)}</b></p>
              <p>Members: <b class="text-[#292929]">${c.members_count}</b></p>
              <p>Duration: <b class="text-[#292929]">${c.duration_months} months</b></p>
              <p>Start Date: <b class="text-[#292929]">${c.auction_date || 'N/A'}</b></p>
            </div>
            <div class="flex flex-col sm:flex-row gap-2 mt-4 pt-4 border-t border-[#E8D9A6]">
              <button onclick="nav('detail', ${c.id})" class="flex-1 bg-[#FFFDF5] border border-[#C9A227] text-[#C9A227] px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#E8D9A6] transition text-center">View</button>
              <button onclick="editChit(${c.id})" class="flex-1 bg-yellow-50 border border-yellow-300 text-yellow-700 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-yellow-100 transition text-center">Edit</button>
              <button onclick="deleteChit(${c.id})" class="flex-1 bg-red-50 border border-red-300 text-red-700 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-red-100 transition text-center">Delete</button>
            </div>
          </div>
        `).join('') || '<p class="text-slate-500">No chit schemes found.</p>'}
      </div>
    </main>`;
}

function renderAddForm(edit = null) {
  const c = edit || { name: '', total_value: '', members_count: '', duration_months: '', auction_date: '' };
  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 max-w-3xl bg-[#FFFFFF] min-h-screen">
      <h1 class="text-2xl font-bold mb-4 text-[#C9A227]">${edit ? 'Edit' : 'Add New'} Chit Scheme</h1>
      <div class="${cardClass} space-y-4">
        <input id="f_name" placeholder="Chit Scheme Name" value="${c.name}" class="w-full px-4 py-3 border border-[#E8D9A6] rounded-lg focus:ring-2 focus:ring-[#C9A227] outline-none bg-white"/>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input id="f_total" type="number" placeholder="Total Chit Value ₹" value="${c.total_value}" class="px-4 py-3 border border-[#E8D9A6] rounded-lg bg-white"/>
          <input id="f_members" type="number" placeholder="Number of Members" value="${c.members_count}" class="px-4 py-3 border border-[#E8D9A6] rounded-lg bg-white"/>
          <input id="f_duration" type="number" placeholder="Duration (Months)" value="${c.duration_months}" class="px-4 py-3 border border-[#E8D9A6] rounded-lg bg-white"/>
          <div>
            <label class="text-xs text-slate-500 mb-1 block">Scheme Start Month</label>
            <input id="f_date" type="date" value="${c.auction_date || ''}" class="w-full px-4 py-3 border border-[#E8D9A6] rounded-lg bg-white"/>
          </div>
        </div>
        <div class="pt-4 flex flex-col md:flex-row gap-2">
          <button onclick="saveChit(${edit ? c.id : 'null'})" class="${primaryBtn} px-6 py-3 md:py-2 w-full md:w-auto">Save Scheme</button>
          <button onclick="nav('dashboard')" class="bg-gray-200 text-gray-700 px-6 py-3 md:py-2 rounded-lg font-semibold w-full md:w-auto hover:bg-gray-300">Cancel</button>
        </div>
      </div>
    </main>`;
}

async function saveChit(id) {
  const body = {
    name: $('f_name').value,
    total_value: +$('f_total').value,
    members_count: +$('f_members').value,
    duration_months: +$('f_duration').value,
    auction_date: $('f_date').value,
  };
  if (!body.name || !body.total_value) return alert('Fill required fields');
  if (id) await api('/chits/' + id, 'PUT', { ...body, status: 'Active' });
  else await api('/chits', 'POST', body);
  nav('dashboard');
}

async function editChit(id) {
  const c = await api('/chits/' + id);
  renderAddForm(c);
}

async function deleteChit(id) {
  if (!confirm('WARNING: Deleting this chit will permanently delete ALL its members, payments, and history. Continue?')) return;
  await api('/chits/' + id, 'DELETE');
  nav('dashboard');
}

async function renderDetail(id) {
  const c = await api('/chits/' + id);
  
  const payMap = {};
  c.payments.forEach(p => payMap[`${p.member_id}-${p.month_number}`] = p);

  const currentAuction = c.auctions.find(a => a.month_number === state.activeMonth);
  const months = Array.from({ length: c.duration_months }, (_, i) => i + 1);
  
  const monthTabs = months.map(m => {
    const monthName = getMonthName(c.auction_date, m);
    return `
    <button onclick="state.activeMonth=${m}; renderDetail(${id})" 
      class="px-4 py-2 rounded-t-lg font-semibold border-b-2 whitespace-nowrap ${state.activeMonth === m ? 'bg-[#FFFDF5] border-[#C9A227] text-[#C9A227]' : 'bg-transparent border-transparent text-slate-500 hover:bg-gray-100'}">
      ${monthName}
    </button>
  `}).join('');

  const currentMonthName = getMonthName(c.auction_date, state.activeMonth);

  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 bg-[#FFFFFF] min-h-screen">
      <div class="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div>
          <button onclick="nav('dashboard')" class="text-[#C9A227] text-sm font-semibold mb-2 hover:underline">← Back to Main</button>
          <h1 class="text-2xl md:text-3xl font-extrabold text-[#292929]">${c.name}</h1>
          <p class="text-xs md:text-sm text-slate-500">Total: ${fmt(c.total_value)} · ${c.members_count} Members · Starts: ${c.auction_date || 'N/A'}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-6 gap-2 md:gap-4 mb-6">
        <div class="${cardClass} border-l-4 border-blue-500">
          <p class="text-[10px] md:text-xs text-slate-500">Total Members</p>
          <p class="text-lg md:text-2xl font-bold">${c.members.length}</p>
        </div>
        <div class="${cardClass} border-l-4 border-teal-500">
          <p class="text-[10px] md:text-xs text-slate-500">Paid (Curr M)</p>
          <p class="text-lg md:text-2xl font-bold text-teal-600">${c.stats.paidMembersCount}</p>
        </div>
        <div class="${cardClass} border-l-4 border-orange-500">
          <p class="text-[10px] md:text-xs text-slate-500">Unpaid (Curr M)</p>
          <p class="text-lg md:text-2xl font-bold text-orange-600">${c.stats.unpaidMembersCount}</p>
        </div>
        <div class="${cardClass} border-l-4 border-green-500">
          <p class="text-[10px] md:text-xs text-slate-500">Collected</p>
          <p class="text-lg md:text-2xl font-bold text-green-600">${fmt(c.stats.collected)}</p>
        </div>
        <div class="${cardClass} border-l-4 border-red-500">
          <p class="text-[10px] md:text-xs text-slate-500">Pending</p>
          <p class="text-lg md:text-2xl font-bold text-red-600">${fmt(c.stats.pending)}</p>
        </div>
        <div class="${cardClass} border-l-4 border-[#C9A227]">
          <p class="text-[10px] md:text-xs text-slate-500">Commission</p>
          <p class="text-lg md:text-2xl font-bold text-[#C9A227]">${fmt(c.stats.commission)}</p>
        </div>
      </div>

      <div class="flex overflow-x-auto space-x-2 border-b border-[#E8D9A6] mb-6 pb-1 hide-scrollbar">
        ${monthTabs}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Winner Entry Form -->
        <div class="lg:col-span-1 ${cardClass} h-fit">
          <h2 class="text-lg font-bold mb-4 text-[#C9A227] border-b border-[#E8D9A6] pb-2">Winner & Auction: ${currentMonthName}</h2>
          <div class="space-y-3">
            <div>
              <label class="text-xs font-semibold text-slate-600">Auction Date</label>
              <input id="a_date" type="date" value="${currentAuction?.auction_date || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
            </div>
            <div>
              <label class="text-xs font-semibold text-slate-600">Winner Name</label>
              <input id="a_winner" value="${currentAuction?.winner_name || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
            </div>
            <div>
              <label class="text-xs font-semibold text-slate-600">Winner Mobile</label>
              <input id="a_win_mob" value="${currentAuction?.winner_mobile || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Total Amt</label>
                <input id="a_total" type="number" value="${currentAuction?.total_chit_amount || c.total_value}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Pata Amt</label>
                <input id="a_pata" type="number" value="${currentAuction?.auction_pata || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Commission</label>
                <input id="a_comm" type="number" value="${currentAuction?.owner_commission || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Katubadi</label>
                <input id="a_katubadi" type="number" value="${currentAuction?.katubadi || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
            </div>
            <div>
                <label class="text-[11px] font-semibold text-slate-600">Winner Amt</label>
                <input id="a_win_pay" type="number" value="${currentAuction?.winner_amount || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Other Chgs</label>
                <input id="a_other" type="number" value="${currentAuction?.other_charges || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
              <div>
                <label class="text-[11px] font-semibold text-slate-600">Remarks</label>
                <input id="a_notes" value="${currentAuction?.notes || ''}" class="w-full px-3 py-2 md:py-1.5 border border-[#E8D9A6] rounded-lg text-sm bg-white"/>
              </div>
            </div>
            <button onclick="saveAuction(${id})" class="${primaryBtn} w-full py-3 md:py-2 mt-2">Save Winner Details</button>
          </div>
        </div>

        <!-- Member Payments -->
        <div class="lg:col-span-2 bg-white rounded-xl shadow-sm border border-[#E8D9A6] overflow-hidden flex flex-col">
          <div class="p-4 border-b border-[#E8D9A6] flex flex-col sm:flex-row justify-between items-start sm:items-center bg-[#FFFDF5] gap-2">
            <h2 class="text-lg font-bold text-[#C9A227]">Payments: ${currentMonthName}</h2>
            <button onclick="addMemberPrompt(${id})" class="bg-slate-800 text-white text-sm px-4 py-2 rounded-lg hover:bg-slate-900 transition w-full sm:w-auto">+ Add Member</button>
          </div>
          
          <div class="hidden md:block overflow-y-auto max-h-[600px]">
            <table class="w-full text-sm text-left">
              <thead class="bg-[#FFFDF5] text-[#292929] border-b border-[#E8D9A6] sticky top-0 shadow-sm z-10">
                <tr>
                  <th class="p-3">Member Name</th>
                  <th class="p-3">Amount to Pay (₹)</th>
                  <th class="p-3">Status</th>
                  <th class="p-3">Date/Method</th>
                  <th class="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${c.members.map(m => {
                  const p = payMap[`${m.id}-${state.activeMonth}`];
                  const isPaid = p?.status === 'Paid';
                  return `
                  <tr class="border-b border-[#E8D9A6] hover:bg-[#FFFDF5]">
                    <td class="p-3">
                      <button onclick="nav('memberProfile', ${m.id})" class="font-bold text-[#C9A227] hover:underline">${m.name}</button>
                      <div class="text-xs text-slate-500">${m.mobile || 'No Mobile'}</div>
                    </td>
                    <td class="p-3">
                      <input type="number" id="pay_amt_${m.id}" value="${p?.amount || ''}" placeholder="Enter ₹" 
                        class="w-24 px-2 py-1 border border-[#E8D9A6] rounded text-sm bg-yellow-50 focus:outline-none focus:border-[#C9A227]" onblur="updatePaymentField(${id}, ${m.id}, ${state.activeMonth})"/>
                    </td>
                    <td class="p-3">
                      <button onclick="togglePayment(${id}, ${m.id}, ${state.activeMonth}, '${isPaid ? 'Not Paid' : 'Paid'}')" 
                        class="px-3 py-1 rounded text-xs font-bold ${isPaid ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'}">
                        ${isPaid ? 'PAID' : 'NOT PAID'}
                      </button>
                    </td>
                    <td class="p-3 text-slate-500 text-xs">
                      ${isPaid ? `${p.payment_date || ''}<br>${p.payment_method || ''}` : '-'}
                    </td>
                    <td class="p-3 text-center space-x-2">
                      <button onclick="editMemberPrompt(${id}, ${m.id}, '${m.name}', '${m.mobile || ''}', '${m.address || ''}')" class="text-yellow-600 hover:text-yellow-800 text-xs font-bold">Edit</button>
                      <button onclick="deleteMember(${id}, ${m.id})" class="text-red-500 hover:text-red-700 text-xs font-bold">Delete</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div class="md:hidden p-4 space-y-4 bg-[#FFFDF5] overflow-y-auto max-h-[600px]">
             ${c.members.map(m => {
                const p = payMap[`${m.id}-${state.activeMonth}`];
                const isPaid = p?.status === 'Paid';
                return `
                <div class="bg-white p-4 rounded-xl border border-[#E8D9A6] shadow-sm">
                  <div class="flex justify-between items-start mb-2">
                    <div>
                      <button onclick="nav('memberProfile', ${m.id})" class="font-bold text-[#C9A227] text-lg">${m.name}</button>
                      <div class="text-xs text-slate-500">${m.mobile || 'No Mobile'}</div>
                    </div>
                    <button onclick="togglePayment(${id}, ${m.id}, ${state.activeMonth}, '${isPaid ? 'Not Paid' : 'Paid'}')" 
                      class="px-3 py-1 rounded text-xs font-bold ${isPaid ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'}">
                      ${isPaid ? 'PAID' : 'NOT PAID'}
                    </button>
                  </div>
                  <div class="flex items-center justify-between mt-3 bg-[#FFFDF5] p-2 rounded border border-[#E8D9A6]">
                    <label class="text-xs font-semibold text-slate-600">Amount (₹):</label>
                    <input type="number" id="pay_amt_mob_${m.id}" value="${p?.amount || ''}" placeholder="Enter ₹" 
                      class="w-24 px-2 py-1 border border-[#E8D9A6] rounded text-sm text-right bg-yellow-50" onblur="updatePaymentFieldMob(${id}, ${m.id}, ${state.activeMonth})"/>
                  </div>
                  ${isPaid ? `<div class="text-xs text-slate-500 mt-2 text-right">${p.payment_date || ''} • ${p.payment_method || ''}</div>` : ''}
                  <div class="mt-3 flex gap-2 border-t border-[#E8D9A6] pt-2">
                    <button onclick="editMemberPrompt(${id}, ${m.id}, '${m.name}', '${m.mobile || ''}', '${m.address || ''}')" class="flex-1 text-yellow-600 text-xs font-bold py-1">Edit</button>
                    <button onclick="deleteMember(${id}, ${m.id})" class="flex-1 text-red-500 text-xs font-bold py-1">Delete</button>
                  </div>
                </div>
             `}).join('')}
          </div>
        </div>
      </div>

      <!-- MONTHLY CHIT WINNER HISTORY -->
      <div class="bg-white rounded-xl shadow-sm border border-[#E8D9A6] overflow-hidden mt-8">
        <div class="p-4 border-b border-[#E8D9A6] bg-[#FFFDF5]">
          <h2 class="text-lg font-bold text-[#C9A227]">Monthly Chit Winner History</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left min-w-[700px]">
            <thead class="bg-[#FFFDF5] text-[#292929] border-b border-[#E8D9A6]">
              <tr>
                <th class="p-3">Month</th>
                <th class="p-3">Chit Winner</th>
                <th class="p-3">Winner Mobile</th>
                <th class="p-3">Pata</th>
                <th class="p-3">Commission</th>
                <th class="p-3">Katubadi</th>
                <th class="p-3">Winner Amt</th>
                <th class="p-3">Remarks</th>
                <th class="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              ${c.auctions.map(a => {
                const mName = getMonthName(c.auction_date, a.month_number);
                return `
                <tr class="border-b border-[#E8D9A6] hover:bg-[#FFFDF5]">
                  <td class="p-3 font-bold whitespace-nowrap">${mName}</td>
                  <td class="p-3 font-semibold text-[#C9A227]">${a.winner_name || '-'}</td>
                  <td class="p-3">${a.winner_mobile || '-'}</td>
                  <td class="p-3">${fmt(a.auction_pata)}</td>
                  <td class="p-3 text-blue-700 font-semibold">${fmt(a.owner_commission)}</td>
                  <td class="p-3">${fmt(a.katubadi)}</td>
                  <td class="p-3 font-bold">${fmt(a.winner_amount)}</td>
                  <td class="p-3 text-xs text-slate-500">${a.notes || '-'}</td>
                  <td class="p-3"><button onclick="state.activeMonth=${a.month_number}; renderDetail(${id})" class="text-[#C9A227] font-bold text-xs hover:underline">Edit</button></td>
                </tr>
              `}).join('') || '<tr><td colspan="9" class="text-center py-4 text-slate-400">No auctions recorded yet</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    </main>`;
}

function renderGlobalSearch() {
  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 max-w-4xl mx-auto bg-[#FFFFFF] min-h-screen">
      <h1 class="text-2xl font-bold mb-6 text-[#C9A227]">Global Member Search</h1>
      
      <div class="bg-white rounded-xl shadow-sm border border-[#E8D9A6] p-4 mb-6">
        <input type="text" id="globalSearchInput" placeholder="Search Member by Name, Mobile Number, or ID..." 
          class="w-full px-4 py-4 text-lg border-2 border-[#C9A227] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E6C875] text-[#292929]"
          oninput="performSearch(this.value)" autocomplete="off"/>
      </div>

      <div id="searchResults" class="space-y-4">
        <p class="text-slate-500 text-center mt-10">Start typing to search all schemes...</p>
      </div>
    </main>`;
}

async function performSearch(q) {
  if(q.length < 2) {
    $('searchResults').innerHTML = '<p class="text-slate-500 text-center mt-10">Type at least 2 characters...</p>';
    return;
  }
  try {
    const results = await api('/global-members/search?q=' + encodeURIComponent(q));
    
    if(!results || results.length === 0) {
      $('searchResults').innerHTML = '<p class="text-slate-500 text-center mt-10">No members found.</p>';
      return;
    }

    $('searchResults').innerHTML = results.map(m => `
      <div class="bg-white rounded-xl shadow-sm border border-[#E8D9A6] p-4 hover:shadow-md transition">
        <div onclick="nav('memberProfile', ${m.id})" class="cursor-pointer flex justify-between items-center border-b border-[#E8D9A6] pb-3 mb-3">
          <div>
            <h3 class="font-bold text-lg text-[#C9A227]">${m.name}</h3>
            <p class="text-sm text-slate-500">${m.mobile || 'No Mobile'} · ${m.address || 'No Address'}</p>
          </div>
          <div class="text-right">
            <span class="bg-[#FFFDF5] border border-[#C9A227] text-[#C9A227] text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap">${m.chits_joined} Scheme(s)</span>
          </div>
        </div>
        
        <div class="space-y-2">
          ${m.schemes_details.map(s => `
            <div class="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <p class="font-bold text-slate-800">${s.chit_name}</p>
                <p class="text-xs text-slate-500">Duration: ${s.duration} Months | Start Date: ${s.start_date || 'N/A'}</p>
              </div>
              <div class="text-right mt-2 sm:mt-0">
                <p class="font-bold text-blue-700">${fmt(s.chit_value)}</p>
                <button onclick="nav('memberProfile', ${m.id})" class="text-[#C9A227] text-xs font-bold hover:underline mt-1">View Profile →</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error(err);
    $('searchResults').innerHTML = '<p class="text-red-500 text-center mt-10">Error searching. Check console.</p>';
  }
}

async function renderMemberProfile(memberId) {
  const data = await api('/global-members/' + memberId);
  state.currentMember = data;
  
  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 max-w-5xl mx-auto bg-[#FFFFFF] min-h-screen">
      <button onclick="nav('search')" class="text-[#C9A227] text-sm font-semibold mb-4 hover:underline">← Back to Search</button>
      
      <div class="bg-[#FFFDF5] border border-[#E8D9A6] rounded-xl shadow-md p-6 mb-6">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 class="text-3xl font-bold mb-1 text-[#C9A227]">${data.name}</h1>
            <p class="text-[#292929]">${data.mobile || 'No Mobile'} · ${data.address || 'No Address'}</p>
            <p class="text-sm text-slate-500 mt-1">ID: ${data.id}</p>
          </div>
          <button onclick="generateReportModal()" class="bg-[#C9A227] hover:bg-[#b08f20] text-white font-bold px-6 py-3 rounded-lg shadow-md transition w-full md:w-auto">
            📄 Generate Member Report
          </button>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div class="bg-white border border-[#E8D9A6] rounded-lg p-3 shadow-sm">
            <p class="text-xs text-slate-500 uppercase">Total Paid</p>
            <p class="text-2xl font-bold text-green-600">${fmt(data.totalPaid)}</p>
          </div>
          <div class="bg-white border border-[#E8D9A6] rounded-lg p-3 shadow-sm">
            <p class="text-xs text-slate-500 uppercase">Total Pending</p>
            <p class="text-2xl font-bold text-red-600">${fmt(data.totalPending)}</p>
          </div>
          <div class="bg-white border border-[#E8D9A6] rounded-lg p-3 shadow-sm">
            <p class="text-xs text-slate-500 uppercase">Paid Months</p>
            <p class="text-2xl font-bold text-slate-700">${data.totalPaidMonths}</p>
          </div>
          <div class="bg-white border border-[#E8D9A6] rounded-lg p-3 shadow-sm">
            <p class="text-xs text-slate-500 uppercase">Pending Months</p>
            <p class="text-2xl font-bold text-slate-700">${data.totalPendingMonths}</p>
          </div>
        </div>
      </div>

      <h2 class="text-xl font-bold mb-4 text-[#292929]">Scheme-wise Breakdown</h2>
      
      <div class="space-y-4">
        ${data.schemes.map(s => `
          <div class="bg-white rounded-xl shadow-sm border border-[#E8D9A6] p-5 hover:shadow-md transition">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2 border-b border-[#E8D9A6] pb-3">
              <div>
                <h3 class="font-bold text-lg text-[#C9A227]">${s.chit_name}</h3>
                <p class="text-xs text-slate-500">Value: ${fmt(s.chit_value)} · ${s.duration} Months · Joined: ${s.joining_date}</p>
              </div>
              <div class="flex gap-2">
                <button onclick="openSchemeHistory(${s.member_id}, ${s.chit_id}, '${s.chit_name}')" class="bg-[#FFFDF5] border border-[#C9A227] text-[#C9A227] px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#E8D9A6] transition">View History</button>
                <button onclick="updatePaymentModal(${s.member_id}, ${s.chit_id})" class="bg-blue-50 border border-blue-300 text-blue-700 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-blue-100 transition">Update Payment</button>
              </div>
            </div>
            
            <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
              <div class="bg-slate-50 p-2 rounded text-center border border-slate-100">
                <p class="text-[10px] text-slate-500 uppercase">Paid</p>
                <p class="font-bold text-green-600">${fmt(s.paid)}</p>
              </div>
              <div class="bg-slate-50 p-2 rounded text-center border border-slate-100">
                <p class="text-[10px] text-slate-500 uppercase">Pending</p>
                <p class="font-bold text-red-600">${fmt(s.pending)}</p>
              </div>
              <div class="bg-slate-50 p-2 rounded text-center border border-slate-100">
                <p class="text-[10px] text-slate-500 uppercase">Paid Mo.</p>
                <p class="font-bold text-slate-700">${s.paidMonths}</p>
              </div>
              <div class="bg-slate-50 p-2 rounded text-center border border-slate-100">
                <p class="text-[10px] text-slate-500 uppercase">Pend. Mo.</p>
                <p class="font-bold text-slate-700">${s.pendingMonths}</p>
              </div>
              <div class="bg-slate-50 p-2 rounded text-center border border-slate-100 col-span-2 md:col-span-1">
                <p class="text-[10px] text-slate-500 uppercase">Last Paid</p>
                <p class="font-bold text-blue-600 text-sm truncate">${s.lastPaymentDate}</p>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </main>`;
}

async function updatePaymentModal(memberId, chitId) {
  const c = await api('/chits/' + chitId);
  const payments = c.payments.filter(p => p.member_id === memberId).sort((a,b) => a.month_number - b.month_number);
  
  const html = `
    <div class="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        <div class="p-4 bg-[#C9A227] text-white flex justify-between items-center">
          <h3 class="text-lg font-bold">Update Payment</h3>
          <button onclick="this.closest('.fixed').remove()" class="text-white text-2xl font-bold">&times;</button>
        </div>
        <div class="p-4 max-h-[70vh] overflow-y-auto">
          <p class="text-sm text-slate-600 mb-4">Select a month to edit its payment status and amount.</p>
          <div class="space-y-2">
            ${payments.map(p => {
              const mName = getMonthName(c.auction_date, p.month_number);
              return `
              <div class="flex justify-between items-center bg-slate-50 p-3 rounded border border-slate-200">
                <div>
                  <p class="font-bold">${mName}</p>
                  <p class="text-xs ${p.status === 'Paid' ? 'text-green-600' : 'text-red-500'} font-bold">${p.status} - ${fmt(p.amount)}</p>
                </div>
                <button onclick="editPaymentRecord(${p.id}, ${p.amount}, '${p.status}', '${p.payment_date || ''}', '${p.payment_method || ''}', '${p.remarks || ''}', ${chitId})" class="text-blue-600 text-sm font-bold hover:underline">Edit</button>
              </div>
            `}).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  const div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstElementChild);
}

async function editPaymentRecord(id, amount, status, date, method, remarks, chitId) {
  const newAmount = prompt('Amount to Pay:', amount);
  if(newAmount === null) return;
  const newStatus = prompt('Status (Paid / Not Paid):', status);
  if(newStatus === null) return;
  const newDate = prompt('Payment Date (YYYY-MM-DD):', date);
  if(newDate === null) return;
  const newMethod = prompt('Payment Method:', method);
  if(newMethod === null) return;

  await api('/payments/' + id, 'PUT', {
    amount: +newAmount,
    status: newStatus,
    payment_date: newDate,
    payment_method: newMethod,
    remarks: remarks
  });
  
  alert('Payment Updated!');
  document.querySelector('.fixed').remove();
  renderMemberProfile(state.param);
}

async function openSchemeHistory(memberId, chitId, schemeName) {
  const c = await api('/chits/' + chitId);
  const m = c.members.find(x => x.id === memberId);
  const payments = c.payments.filter(p => p.member_id === memberId).sort((a,b) => a.month_number - b.month_number);
  
  const historyHtml = payments.map(p => {
    const calMonth = getMonthName(c.auction_date, p.month_number);
    return `
    <tr class="border-b border-[#E8D9A6]">
      <td class="p-3 font-bold text-slate-700 whitespace-nowrap">${calMonth}</td>
      <td class="p-3">${fmt(p.amount)}</td>
      <td class="p-3 ${p.status === 'Paid' ? 'text-green-600 font-bold' : 'text-slate-400'}">${p.status === 'Paid' ? fmt(p.amount) : '₹0'}</td>
      <td class="p-3">
        <span class="px-2 py-1 rounded text-xs font-bold ${p.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
          ${p.status}
        </span>
      </td>
      <td class="p-3 text-xs text-slate-500">${p.payment_date || '-'}</td>
      <td class="p-3 text-xs text-slate-500">${p.payment_method || '-'}</td>
    </tr>
  `}).join('');

  const div = document.createElement('div');
  div.className = "fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-2 md:p-4";
  div.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[95vh] md:max-h-[90vh]">
      <div class="p-4 bg-[#C9A227] text-white flex justify-between items-center">
        <div>
          <h3 class="text-lg font-bold">${schemeName}</h3>
          <p class="text-xs text-white/80">Payment History: ${m.name}</p>
        </div>
        <button onclick="this.closest('.fixed').remove()" class="text-white hover:text-gray-200 text-2xl font-bold p-2">&times;</button>
      </div>
      <div class="overflow-y-auto w-full">
        <table class="w-full text-sm text-left min-w-[500px]">
          <thead class="bg-[#FFFDF5] text-[#292929] sticky top-0 border-b border-[#E8D9A6]">
            <tr><th class="p-3">Month</th><th class="p-3">Amount to Pay</th><th class="p-3">Paid</th><th class="p-3">Status</th><th class="p-3">Date</th><th class="p-3">Method</th></tr>
          </thead>
          <tbody>${historyHtml || '<tr><td colspan="6" class="text-center p-6 text-slate-500">No payments recorded yet</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
  document.body.appendChild(div);
}

function generateReportModal() {
  const m = state.currentMember;
  const html = `
    <div class="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-4xl flex flex-col my-8 relative">
        <div class="p-4 bg-[#C9A227] text-white flex justify-between items-center rounded-t-xl sticky top-0 z-10 print:hidden">
          <h3 class="text-lg font-bold">Member Report Preview</h3>
          <button onclick="this.closest('.fixed').remove()" class="text-white hover:text-gray-200 text-3xl leading-none">&times;</button>
        </div>
        
        <div class="p-8 space-y-6" id="printableReport">
          <div class="flex justify-between items-center border-b-2 border-[#C9A227] pb-4">
            <div class="flex items-center gap-3">
              <img src="logo.jpg" class="w-16 h-16 rounded-full border-2 border-[#C9A227]" onerror="this.style.display='none'"/>
              <div>
                <h1 class="text-2xl font-extrabold text-[#C9A227] tracking-wider">MADINA CHITS</h1>
                <p class="text-sm text-slate-500">Premium Financial Management</p>
              </div>
            </div>
            <div class="text-right text-sm text-slate-600">
              <p><b>Report Date:</b> ${new Date().toLocaleDateString()}</p>
              <p><b>Member ID:</b> ${m.id}</p>
            </div>
          </div>

          <div class="bg-[#FFFDF5] p-4 rounded border border-[#E8D9A6] grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-slate-500">Member Name</p>
              <p class="font-bold text-lg text-[#292929]">${m.name}</p>
            </div>
            <div>
              <p class="text-sm text-slate-500">Mobile Number</p>
              <p class="font-bold text-[#292929]">${m.mobile || '-'}</p>
            </div>
            <div class="col-span-2">
              <p class="text-sm text-slate-500">Address</p>
              <p class="font-bold text-[#292929]">${m.address || '-'}</p>
            </div>
          </div>

          <div>
            <h3 class="text-lg font-bold text-[#C9A227] border-b border-[#E8D9A6] pb-1 mb-3">Overall Summary (${m.schemes.length} Schemes)</h3>
            <div class="grid grid-cols-4 gap-2 text-center text-sm">
              <div class="border border-[#E8D9A6] p-2 rounded bg-green-50"><span class="block text-xs text-slate-500">Total Paid</span><b class="text-green-700">${fmt(m.totalPaid)}</b></div>
              <div class="border border-[#E8D9A6] p-2 rounded bg-red-50"><span class="block text-xs text-slate-500">Total Pending</span><b class="text-red-700">${fmt(m.totalPending)}</b></div>
              <div class="border border-[#E8D9A6] p-2 rounded bg-gray-50"><span class="block text-xs text-slate-500">Paid Months</span><b>${m.totalPaidMonths}</b></div>
              <div class="border border-[#E8D9A6] p-2 rounded bg-gray-50"><span class="block text-xs text-slate-500">Pending Months</span><b>${m.totalPendingMonths}</b></div>
            </div>
          </div>

          ${m.schemes.map(s => `
            <div class="mt-6">
              <h3 class="text-lg font-bold text-[#C9A227] border-b border-[#E8D9A6] pb-1 mb-2">Scheme: ${s.chit_name}</h3>
              <p class="text-sm mb-3">Value: <b>${fmt(s.chit_value)}</b> | Duration: <b>${s.duration} Months</b> | Joined: <b>${s.joining_date}</b></p>
              
              <table class="w-full text-sm text-left border border-[#E8D9A6]">
                <thead class="bg-[#FFFDF5] text-[#292929]">
                  <tr>
                    <th class="p-2 border-b border-[#E8D9A6]">Month</th>
                    <th class="p-2 border-b border-[#E8D9A6]">Amount to Pay</th>
                    <th class="p-2 border-b border-[#E8D9A6]">Amount Paid</th>
                    <th class="p-2 border-b border-[#E8D9A6]">Status</th>
                    <th class="p-2 border-b border-[#E8D9A6]">Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${s.payments.map(p => {
                    const calMonth = getMonthName(s.joining_date, p.month_number);
                    const isPaid = p.status === 'Paid';
                    return `
                      <tr class="border-b border-[#E8D9A6]">
                        <td class="p-2 font-semibold">${calMonth}</td>
                        <td class="p-2">${fmt(p.amount)}</td>
                        <td class="p-2 ${isPaid ? 'text-green-600 font-bold' : 'text-slate-400'}">${isPaid ? fmt(p.amount) : '₹0'}</td>
                        <td class="p-2"><span class="${isPaid ? 'text-green-600' : 'text-red-500'} font-bold">${p.status}</span></td>
                        <td class="p-2 text-xs text-slate-500">${p.payment_date || '-'}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `).join('')}
        </div>

        <div class="p-4 bg-gray-50 border-t border-[#E8D9A6] flex flex-wrap gap-2 justify-end rounded-b-xl print:hidden">
          <button onclick="window.print()" class="bg-gray-800 text-white px-4 py-2 rounded hover:bg-gray-900 transition">🖨️ Print</button>
          <button onclick="downloadCSV()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition">📊 Excel (CSV)</button>
          <button onclick="window.print()" class="bg-[#C9A227] text-white px-4 py-2 rounded hover:bg-[#b08f20] transition">📄 Save as PDF</button>
        </div>
      </div>
    </div>
  `;
  const div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstElementChild);
}

function downloadCSV() {
  const m = state.currentMember;
  let csv = "MADINA CHITS - MEMBER REPORT\n\n";
  csv += `Member Name,${m.name}\nMobile,${m.mobile}\nAddress,${m.address}\nReport Date,${new Date().toLocaleDateString()}\n\n`;
  csv += `OVERALL SUMMARY\nTotal Paid,${m.totalPaid}\nTotal Pending,${m.totalPending}\nPaid Months,${m.totalPaidMonths}\nPending Months,${m.totalPendingMonths}\n\n`;

  m.schemes.forEach(s => {
    csv += `SCHEME: ${s.chit_name}\n`;
    csv += `Value,${s.chit_value}\nDuration,${s.duration} Months\nJoined,${s.joining_date}\n\n`;
    csv += `Month,Amount to Pay,Amount Paid,Status,Date,Method\n`;
    s.payments.forEach(p => {
      const calMonth = getMonthName(s.joining_date, p.month_number);
      csv += `"${calMonth}",${p.amount},${p.status === 'Paid' ? p.amount : 0},${p.status},${p.payment_date || '-'},${p.payment_method || '-'}\n`;
    });
    csv += `\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); 
  a.download = `Report_${m.name.replace(/\s+/g, '_')}.csv`; 
  a.click();
}

async function saveAuction(chitId) {
  const body = {
    month_number: state.activeMonth,
    auction_date: $('a_date').value,
    total_chit_amount: +$('a_total').value,
    auction_pata: +$('a_pata').value || 0,
    owner_commission: +$('a_comm').value || 0,
    katubadi: +$('a_katubadi').value || 0,
    winner_name: $('a_winner').value,
    winner_mobile: $('a_win_mob').value,
    winner_amount: +$('a_win_pay').value || 0,
    other_charges: +$('a_other').value || 0,
    notes: $('a_notes').value
  };
  
  await api(`/chits/${chitId}/auctions`, 'POST', body);
  alert(`Winner Details Saved!`);
  renderDetail(chitId);
}

async function updatePaymentField(chitId, memberId, month) {
  const val = +$(`pay_amt_${memberId}`).value || 0;
  const c = await api('/chits/' + chitId);
  const p = c.payments.find(x => x.member_id === memberId && x.month_number === month);
  
  if (p) {
    await api('/payments/' + p.id, 'PUT', { ...p, amount: val });
  } else {
    alert("Please save the Auction Details for this month first.");
  }
}

async function updatePaymentFieldMob(chitId, memberId, month) {
  const val = +$(`pay_amt_mob_${memberId}`).value || 0;
  const c = await api('/chits/' + chitId);
  const p = c.payments.find(x => x.member_id === memberId && x.month_number === month);
  
  if (p) {
    await api('/payments/' + p.id, 'PUT', { ...p, amount: val });
  }
}

async function togglePayment(chitId, memberId, month, newStatus) {
  const c = await api('/chits/' + chitId);
  const p = c.payments.find(x => x.member_id === memberId && x.month_number === month);
  if (!p) return alert('Please click "Save Winner Details" for this month first before marking payments!');

  let date = p.payment_date;
  let method = p.payment_method;
  if (newStatus === 'Paid') {
    date = new Date().toISOString().slice(0, 10);
    method = prompt('Payment method (Cash / UPI / Bank):', 'Cash') || 'Cash';
  } else {
    date = null; method = null;
  }

  const val = +$(`pay_amt_${memberId}`)?.value || +$(`pay_amt_mob_${memberId}`)?.value || p.amount;
  await api('/payments/' + p.id, 'PUT', { amount: val, status: newStatus, payment_date: date, payment_method: method, remarks: '' });
  renderDetail(chitId);
}

async function addMemberPrompt(chitId) {
  const name = prompt('Enter Member Name:');
  if (!name) return;
  const mobile = prompt('Enter Mobile Number:') || '';
  const address = prompt('Enter Address (optional):') || '';
  await api(`/chits/${chitId}/members`, 'POST', { name, mobile, address, joining_date: new Date().toISOString().slice(0,10) });
  renderDetail(chitId);
}

async function editMemberPrompt(chitId, memberId, oldName, oldMobile, oldAddress) {
  const name = prompt('Edit Member Name:', oldName);
  if (!name) return;
  const mobile = prompt('Edit Mobile Number:', oldMobile) || '';
  const address = prompt('Edit Address:', oldAddress) || '';
  await api(`/members/${memberId}`, 'PUT', { name, mobile, address, joining_date: new Date().toISOString().slice(0,10) });
  renderDetail(chitId);
}

async function deleteMember(chitId, memberId) {
  if (!confirm('Delete this member and all their payment history?')) return;
  await api(`/members/${memberId}`, 'DELETE');
  renderDetail(chitId);
}

async function renderReports() {
  const data = await api('/chits');
  app.innerHTML = `
    ${sidebar()}
    <main class="md:ml-64 p-4 md:p-6 bg-[#FFFFFF] min-h-screen">
      <h1 class="text-2xl font-bold mb-4 text-[#C9A227]">Global Reports</h1>
      <div class="bg-white rounded-xl shadow-sm border border-[#E8D9A6] overflow-x-auto">
        <table class="w-full text-sm text-left min-w-[500px]">
          <thead class="bg-[#FFFDF5] border-b border-[#E8D9A6]">
            <tr><th class="p-3">Scheme Name</th><th class="p-3">Total Value</th><th class="p-3">Members</th><th class="p-3">Status</th></tr>
          </thead>
          <tbody>${data.map(c => `
            <tr class="border-b border-[#E8D9A6] hover:bg-[#FFFDF5]">
              <td class="p-3 font-semibold text-[#C9A227]">${c.name}</td>
              <td class="p-3 text-[#292929]">${fmt(c.total_value)}</td>
              <td class="p-3 text-[#292929]">${c.members_count}</td>
              <td class="p-3"><span class="bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded text-xs">${c.status}</span></td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>`;
}

// Boot up the app directly to the dashboard
render();