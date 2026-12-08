// =====================================================
// MONITORING OPERASIONAL QURBAN - App Logic
// =====================================================

// ========== KONFIGURASI SUPABASE ==========
const SUPABASE_URL = 'https://xuenosdjnhutbiyhabtb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_OKFfxiDvuPEjc_5clc9GBA_tyxag93V';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ========== STATE ==========
let currentUser = null;
let animals = [];
let donors = [];
let slaughterLogs = [];
let distributions = [];
let currentFilter = 'all';

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', async () => {
  // Cek session
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    currentUser = session.user;
    showApp();
    await loadAllData();
  } else {
    showLogin();
  }

  // Auth state listener
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) {
      currentUser = session.user;
      showApp();
      loadAllData();
    } else if (event === 'SIGNED_OUT') {
      currentUser = null;
      showLogin();
    }
  });

  setupEventListeners();
});

// ========== AUTH ==========
function setupEventListeners() {
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('form-hewan').addEventListener('submit', handleAddHewan);
  document.getElementById('form-donatur').addEventListener('submit', handleAddDonatur);
  document.getElementById('form-sembelih').addEventListener('submit', handleAddSembelih);
  document.getElementById('form-distribusi').addEventListener('submit', handleAddDistribusi);
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');

  errorEl.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Masuk...';

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // onAuthStateChange will handle the rest
  } catch (err) {
    errorEl.textContent = err.message || 'Login gagal. Periksa email & password.';
    errorEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
}

async function handleLogout() {
  if (!confirm('Yakin ingin keluar?')) return;
  await supabaseClient.auth.signOut();
}

function showLogin() {
  document.getElementById('login-page').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
}

function showApp() {
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  lucide.createIcons();
}

// ========== NAVIGATION ==========
function navigate(page) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');

  // Update nav
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-page="${page}"]`).classList.add('active');

  // Update title
  const titles = {
    dashboard: ['Dashboard', 'Monitoring Operasional'],
    hewan: ['Daftar Hewan', 'Kelola hewan qurban'],
    donatur: ['Data Donatur', 'Penyumbang qurban'],
    sembelih: ['Penyembelihan', 'Catat proses sembelih'],
    distribusi: ['Distribusi', 'Pembagian daging']
  };
  document.getElementById('page-title').textContent = titles[page][0];
  document.getElementById('page-subtitle').textContent = titles[page][1];

  // Refresh data if needed
  if (page === 'dashboard') renderDashboard();
  if (page === 'hewan') renderHewan();
  if (page === 'donatur') renderDonatur();
  if (page === 'sembelih') renderSembelih();
  if (page === 'distribusi') renderDistribusi();

  lucide.createIcons();
}

// ========== MODAL ==========
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  // Populate selects
  if (id === 'modal-hewan') populateDonorSelect();
  if (id === 'modal-sembelih') populateAnimalSelect('sembelih-animal', ['terdaftar', 'siap_sembelih']);
  if (id === 'modal-distribusi') populateAnimalSelect('distribusi-animal', ['selesai_sembelih', 'sedang_disembelih']);
  lucide.createIcons();
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  // Reset forms
  const form = document.querySelector(`#${id} form`);
  if (form) form.reset();
}

// ========== TOAST & LOADING ==========
function showToast(message, duration = 2500) {
  const toast = document.getElementById('toast');
  toast.querySelector('div').textContent = message;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), duration);
}

function showLoading(show = true) {
  document.getElementById('loading').classList.toggle('hidden', !show);
}

// ========== DATA LOADING ==========
async function loadAllData() {
  showLoading(true);
  try {
    await Promise.all([
      loadAnimals(),
      loadDonors(),
      loadSlaughterLogs(),
      loadDistributions()
    ]);
    renderDashboard();
    renderHewan();
    renderDonatur();
    renderSembelih();
    renderDistribusi();
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat data: ' + (err.message || err), 6000);
  } finally {
    showLoading(false);
    lucide.createIcons();
  }
}

async function loadAnimals() {
  const { data, error } = await supabaseClient
    .from('animals')
    .select('*, donors(name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  animals = data || [];
}

async function loadDonors() {
  const { data, error } = await supabaseClient
    .from('donors')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  donors = data || [];
}

async function loadSlaughterLogs() {
  const { data, error } = await supabaseClient
    .from('slaughter_logs')
    .select('*, animals(animal_code, animal_type)')
    .order('slaughtered_at', { ascending: false });
  if (error) throw error;
  slaughterLogs = data || [];
}

async function loadDistributions() {
  const { data, error } = await supabaseClient
    .from('distributions')
    .select('*, animals(animal_code, animal_type)')
    .order('distributed_at', { ascending: false });
  if (error) throw error;
  distributions = data || [];
}

// ========== RENDER DASHBOARD ==========
function renderDashboard() {
  const total = animals.length;
  const sembelih = animals.filter(a => ['sedang_disembelih', 'selesai_sembelih', 'didistribusi'].includes(a.status)).length;
  const distribusi = animals.filter(a => a.status === 'didistribusi').length;
  const donaturCount = donors.length;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-sembelih').textContent = sembelih;
  document.getElementById('stat-distribusi').textContent = distribusi;
  document.getElementById('stat-donatur').textContent = donaturCount;

  document.getElementById('stat-sapi').textContent = animals.filter(a => a.animal_type === 'sapi').length;
  document.getElementById('stat-kambing').textContent = animals.filter(a => a.animal_type === 'kambing').length;
  document.getElementById('stat-domba').textContent = animals.filter(a => a.animal_type === 'domba').length;

  // Status breakdown
  const statuses = [
    { key: 'terdaftar', label: 'Terdaftar', color: 'bg-blue-500' },
    { key: 'siap_sembelih', label: 'Siap Sembelih', color: 'bg-amber-500' },
    { key: 'sedang_disembelih', label: 'Sedang Disembelih', color: 'bg-orange-500' },
    { key: 'selesai_sembelih', label: 'Selesai Sembelih', color: 'bg-green-500' },
    { key: 'didistribusi', label: 'Sudah Didistribusi', color: 'bg-teal-500' },
  ];

  const statusHtml = statuses.map(s => {
    const count = animals.filter(a => a.status === s.key).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return `
      <div>
        <div class="flex justify-between text-sm mb-1">
          <span class="text-gray-600">${s.label}</span>
          <span class="font-medium">${count} (${pct}%)</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="${s.color} h-2 rounded-full transition-all" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('status-list').innerHTML = statusHtml || '<p class="text-gray-400 text-sm">Belum ada data</p>';
}

// ========== RENDER HEWAN ==========
function filterHewan(type) {
  currentFilter = type;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active', 'bg-primary-700', 'text-white');
    btn.classList.add('bg-gray-200', 'text-gray-700');
  });
  event.target.classList.add('active', 'bg-primary-700', 'text-white');
  event.target.classList.remove('bg-gray-200', 'text-gray-700');
  renderHewan();
}

function renderHewan() {
  const list = document.getElementById('hewan-list');
  let filtered = animals;
  if (currentFilter !== 'all') {
    filtered = animals.filter(a => a.animal_type === currentFilter);
  }

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <i data-lucide="paw-print" class="w-12 h-12 mx-auto mb-3 opacity-50"></i>
        <p>Belum ada data hewan</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  const statusMap = {
    terdaftar: { label: 'Terdaftar', cls: 'bg-blue-100 text-blue-700' },
    siap_sembelih: { label: 'Siap Sembelih', cls: 'bg-amber-100 text-amber-700' },
    sedang_disembelih: { label: 'Sedang Disembelih', cls: 'bg-orange-100 text-orange-700' },
    selesai_sembelih: { label: 'Selesai Sembelih', cls: 'bg-green-100 text-green-700' },
    didistribusi: { label: 'Didistribusi', cls: 'bg-teal-100 text-teal-700' },
    batal: { label: 'Batal', cls: 'bg-red-100 text-red-700' },
  };

  const typeEmoji = { sapi: '🐄', kambing: '🐐', domba: '🐑', unta: '🐪' };

  list.innerHTML = filtered.map(a => {
    const st = statusMap[a.status] || { label: a.status, cls: 'bg-gray-100 text-gray-700' };
    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-lg">${typeEmoji[a.animal_type] || '🐾'}</span>
              <span class="font-semibold">${a.animal_code}</span>
            </div>
            <p class="text-sm text-gray-500 mt-1 capitalize">${a.animal_type}${a.weight_kg ? ` • ${a.weight_kg} kg` : ''}</p>
            ${a.donors?.name ? `<p class="text-xs text-gray-400 mt-0.5">Donatur: ${a.donors.name}</p>` : ''}
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-medium ${st.cls}">${st.label}</span>
        </div>
        ${a.status === 'terdaftar' || a.status === 'siap_sembelih' ? `
          <div class="mt-3 flex gap-2">
            <button onclick="updateAnimalStatus('${a.id}', 'siap_sembelih')" 
              class="flex-1 text-xs py-2 rounded-lg bg-amber-50 text-amber-700 font-medium active:scale-95 transition">
              Siap Sembelih
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
  lucide.createIcons();
}

// ========== RENDER DONATUR ==========
function renderDonatur() {
  const list = document.getElementById('donatur-list');
  if (donors.length === 0) {
    list.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <i data-lucide="users" class="w-12 h-12 mx-auto mb-3 opacity-50"></i>
        <p>Belum ada data donatur</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  list.innerHTML = donors.map(d => `
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
          <i data-lucide="user" class="w-5 h-5 text-primary-700"></i>
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-semibold truncate">${d.name}</p>
          <p class="text-sm text-gray-500">${d.phone || '-'}</p>
          ${d.address ? `<p class="text-xs text-gray-400 truncate">${d.address}</p>` : ''}
        </div>
      </div>
    </div>
  `).join('');
  lucide.createIcons();
}

// ========== RENDER SEMBELIH ==========
function renderSembelih() {
  const list = document.getElementById('sembelih-list');
  if (slaughterLogs.length === 0) {
    list.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <i data-lucide="scissors" class="w-12 h-12 mx-auto mb-3 opacity-50"></i>
        <p>Belum ada catatan penyembelihan</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  list.innerHTML = slaughterLogs.map(s => {
    const date = new Date(s.slaughtered_at).toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div class="flex items-start justify-between">
          <div>
            <p class="font-semibold">${s.animals?.animal_code || '-'}</p>
            <p class="text-sm text-gray-500 capitalize">${s.animals?.animal_type || ''}</p>
            ${s.location ? `<p class="text-xs text-gray-400 mt-1">📍 ${s.location}</p>` : ''}
          </div>
          <span class="text-xs text-gray-400">${date}</span>
        </div>
      </div>
    `;
  }).join('');
}

// ========== RENDER DISTRIBUSI ==========
function renderDistribusi() {
  const list = document.getElementById('distribusi-list');
  if (distributions.length === 0) {
    list.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <i data-lucide="package" class="w-12 h-12 mx-auto mb-3 opacity-50"></i>
        <p>Belum ada catatan distribusi</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  list.innerHTML = distributions.map(d => {
    const date = new Date(d.distributed_at).toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div class="flex items-start justify-between">
          <div>
            <p class="font-semibold">${d.recipient_name}</p>
            <p class="text-sm text-gray-500">${d.animals?.animal_code || '-'} • ${d.portion_kg ? d.portion_kg + ' kg' : ''}</p>
            <p class="text-xs text-gray-400 mt-1 capitalize">${d.recipient_type?.replace('_', ' ')}</p>
          </div>
          <span class="text-xs text-gray-400">${date}</span>
        </div>
      </div>
    `;
  }).join('');
}

// ========== POPULATE SELECTS ==========
function populateDonorSelect() {
  const select = document.getElementById('hewan-donor');
  select.innerHTML = '<option value="">-- Pilih Donatur --</option>' +
    donors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
}

function populateAnimalSelect(selectId, allowedStatuses) {
  const select = document.getElementById(selectId);
  const filtered = animals.filter(a => allowedStatuses.includes(a.status));
  select.innerHTML = '<option value="">-- Pilih Hewan --</option>' +
    filtered.map(a => `<option value="${a.id}">${a.animal_code} (${a.animal_type})</option>`).join('');
}

// ========== CRUD HANDLERS ==========
async function handleAddHewan(e) {
  e.preventDefault();
  showLoading(true);
  try {
    const payload = {
      animal_code: document.getElementById('hewan-code').value.trim(),
      animal_type: document.getElementById('hewan-type').value,
      weight_kg: document.getElementById('hewan-weight').value || null,
      donor_id: document.getElementById('hewan-donor').value || null,
      notes: document.getElementById('hewan-notes').value || null,
      status: 'terdaftar',
      created_by: currentUser?.id
    };

    const { error } = await supabaseClient.from('animals').insert(payload);
    if (error) throw error;

    showToast('Hewan berhasil ditambahkan');
    closeModal('modal-hewan');
    await loadAnimals();
    renderHewan();
    renderDashboard();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Gagal menambah hewan');
  } finally {
    showLoading(false);
  }
}

async function handleAddDonatur(e) {
  e.preventDefault();
  showLoading(true);
  try {
    const payload = {
      name: document.getElementById('donatur-name').value.trim(),
      phone: document.getElementById('donatur-phone').value.trim() || null,
      address: document.getElementById('donatur-address').value.trim() || null,
      notes: document.getElementById('donatur-notes').value.trim() || null,
      created_by: currentUser?.id
    };

    const { error } = await supabaseClient.from('donors').insert(payload);
    if (error) throw error;

    showToast('Donatur berhasil ditambahkan');
    closeModal('modal-donatur');
    await loadDonors();
    renderDonatur();
    renderDashboard();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Gagal menambah donatur');
  } finally {
    showLoading(false);
  }
}

async function handleAddSembelih(e) {
  e.preventDefault();
  showLoading(true);
  try {
    const animalId = document.getElementById('sembelih-animal').value;
    const payload = {
      animal_id: animalId,
      location: document.getElementById('sembelih-location').value.trim() || null,
      notes: document.getElementById('sembelih-notes').value.trim() || null,
      slaughtered_by: currentUser?.id
    };

    const { error } = await supabaseClient.from('slaughter_logs').insert(payload);
    if (error) throw error;

    // Update status hewan
    await supabaseClient.from('animals').update({ status: 'selesai_sembelih' }).eq('id', animalId);

    showToast('Penyembelihan berhasil dicatat');
    closeModal('modal-sembelih');
    await Promise.all([loadSlaughterLogs(), loadAnimals()]);
    renderSembelih();
    renderHewan();
    renderDashboard();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Gagal mencatat penyembelihan');
  } finally {
    showLoading(false);
  }
}

async function handleAddDistribusi(e) {
  e.preventDefault();
  showLoading(true);
  try {
    const animalId = document.getElementById('distribusi-animal').value;
    const payload = {
      animal_id: animalId,
      recipient_name: document.getElementById('distribusi-recipient').value.trim(),
      recipient_type: document.getElementById('distribusi-type').value,
      portion_kg: document.getElementById('distribusi-portion').value || null,
      location: document.getElementById('distribusi-location').value.trim() || null,
      distributed_by: currentUser?.id
    };

    const { error } = await supabaseClient.from('distributions').insert(payload);
    if (error) throw error;

    // Update status hewan
    await supabaseClient.from('animals').update({ status: 'didistribusi' }).eq('id', animalId);

    showToast('Distribusi berhasil dicatat');
    closeModal('modal-distribusi');
    await Promise.all([loadDistributions(), loadAnimals()]);
    renderDistribusi();
    renderHewan();
    renderDashboard();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Gagal mencatat distribusi');
  } finally {
    showLoading(false);
  }
}

async function updateAnimalStatus(id, status) {
  showLoading(true);
  try {
    const { error } = await supabaseClient.from('animals').update({ status }).eq('id', id);
    if (error) throw error;
    showToast('Status diperbarui');
    await loadAnimals();
    renderHewan();
    renderDashboard();
  } catch (err) {
    showToast(err.message || 'Gagal update status');
  } finally {
    showLoading(false);
  }
}
