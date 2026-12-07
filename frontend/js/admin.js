/* =========================================================
   admin.js — Admin panel logic
   Login, upload materials, list/delete them, see messages.
   ========================================================= */

const ADMIN_KEY_STORE = 'rk_admin_key';

const loginCard    = document.getElementById('loginCard');
const uploadCard   = document.getElementById('uploadCard');
const listCard     = document.getElementById('listCard');
const messagesCard = document.getElementById('messagesCard');
const usersCard    = document.getElementById('usersCard');

function showPanels() {
  loginCard.style.display    = 'none';
  uploadCard.style.display   = '';
  listCard.style.display     = '';
  messagesCard.style.display = '';
  usersCard.style.display    = '';
  loadMaterials();
  loadMessages();
  loadUsers();
}

function getKey() { return sessionStorage.getItem(ADMIN_KEY_STORE); }

/* ---- Login ---- */
document.getElementById('loginBtn').addEventListener('click', async () => {
  const key = document.getElementById('adminKey').value.trim();
  if (!key) return;
  try {
    const r = await fetch(window.API_BASE + '/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key }
    });
    if (!r.ok) throw new Error('bad key');
    sessionStorage.setItem(ADMIN_KEY_STORE, key);
    window.toast?.('Admin unlocked.', 'success');
    showPanels();
  } catch (e) {
    window.toast?.('Wrong admin key.', 'error');
  }
});

/* Restore only after revalidating the session-scoped admin key. */
async function restoreAdmin() {
  const key = getKey();
  if (!key) return;
  try {
    const response = await fetch(window.API_BASE + '/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key }
    });
    if (!response.ok) throw new Error('Admin session expired');
    showPanels();
  } catch (error) {
    sessionStorage.removeItem(ADMIN_KEY_STORE);
    loginCard.style.display = '';
  }
}
restoreAdmin();

/* ---- Upload ---- */
document.getElementById('uploadForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const msgEl = document.getElementById('uploadMsg');
  msgEl.classList.remove('show', 'success', 'error');
  try {
    const r = await fetch(window.API_BASE + '/materials', {
      method: 'POST',
      headers: { 'X-Admin-Key': getKey() },
      body: fd
    });
    if (!r.ok) throw new Error((await r.json()).error || 'upload failed');
    msgEl.textContent = 'Uploaded.';
    msgEl.classList.add('show', 'success');
    form.reset();
    loadMaterials();
  } catch (err) {
    msgEl.textContent = 'Error: ' + err.message;
    msgEl.classList.add('show', 'error');
  }
  setTimeout(() => msgEl.classList.remove('show'), 4000);
});

/* ---- Materials list (with delete) ---- */
async function loadMaterials() {
  try {
    const r = await fetch(window.API_BASE + '/materials');
    const items = await r.json();
    const box = document.getElementById('adminList');
    if (items.length === 0) {
      box.innerHTML = '<p style="color:var(--text-dim)">No materials uploaded yet.</p>';
      return;
    }
    box.innerHTML = items.map(m => `
      <div class="admin-item">
        <div class="item-icon">${iconFor(m.file_type)}</div>
        <div>
          <strong>${escapeHtml(m.title)}</strong>
          <span>${escapeHtml(m.category || m.file_type)} · ${m.downloads || 0} dl</span>
        </div>
        <button class="del-btn" data-id="${m.id}" title="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>
        </button>
      </div>`).join('');
    box.querySelectorAll('.del-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this material?')) return;
        const id = btn.dataset.id;
        const r = await fetch(window.API_BASE + '/materials/' + id, {
          method: 'DELETE', headers: { 'X-Admin-Key': getKey() }
        });
        if (r.ok) { window.toast?.('Deleted.', 'success'); loadMaterials(); }
        else window.toast?.('Delete failed.', 'error');
      });
    });
  } catch (e) {
    console.error(e);
  }
}

/* ---- Messages ---- */
async function loadMessages() {
  try {
    const r = await fetch(window.API_BASE + '/admin/messages', {
      headers: { 'X-Admin-Key': getKey() }
    });
    if (!r.ok) return;
    const items = await r.json();
    const box = document.getElementById('messagesList');
    if (items.length === 0) { box.innerHTML = '<p style="color:var(--text-dim)">No messages yet.</p>'; return; }
    box.innerHTML = items.map(m => `
      <div style="padding:16px; border:1px solid var(--border); border-radius:12px; background:var(--bg-elev-2); margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; gap:10px; margin-bottom:8px; flex-wrap:wrap;">
          <strong>${escapeHtml(m.name)}</strong>
          <span style="color:var(--text-dim); font-size:12px;">${new Date(m.created_at).toLocaleString()}</span>
        </div>
        <div style="color:var(--text-dim); font-size:13px; margin-bottom:8px;">
          ${escapeHtml(m.email)} · ${escapeHtml(m.project_type || '')} · ${escapeHtml(m.budget || '')}
        </div>
        <div style="font-size:14px; white-space:pre-wrap;">${escapeHtml(m.message)}</div>
      </div>`).join('');
  } catch (e) { console.error(e); }
}

/* ---- Users ---- */
async function loadUsers() {
  try {
    const r = await fetch(window.API_BASE + '/admin/users', {
      headers: { 'X-Admin-Key': getKey() }
    });
    if (!r.ok) return;
    const items = await r.json();
    const box = document.getElementById('usersList');
    if (items.length === 0) { box.innerHTML = '<p style="color:var(--text-dim)">No sign-ins yet.</p>'; return; }
    box.innerHTML = `<div class="admin-list">${items.map(u => `
      <div class="admin-item">
        <img src="${u.picture || ''}" style="width:42px; height:42px; border-radius:50%;" />
        <div>
          <strong>${escapeHtml(u.name || '')}</strong>
          <span>${escapeHtml(u.email)}</span>
        </div>
      </div>`).join('')}</div>`;
  } catch (e) { console.error(e); }
}

function iconFor(t) {
  if (t === 'pdf')   return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  if (t === 'image') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  if (t === 'video') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
  return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>';
}
function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
