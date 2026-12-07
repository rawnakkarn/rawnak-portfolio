/* =========================================================
   materials.js — Study materials gallery
   ========================================================= */

const materialsGrid = document.getElementById('materialsGrid');
const materialsEmpty = document.getElementById('materialsEmpty');
const modal = document.getElementById('materialModal');
const modalBody = document.getElementById('modalBody');

let allMaterials = [];
let currentType = 'all';

async function loadMaterials() {
  try {
    const r = await fetch(window.API_BASE + '/materials');
    if (!r.ok) throw new Error('bad response');
    allMaterials = await r.json();
    renderMaterials();
  } catch (err) {
    console.warn('Materials fetch failed:', err);
    allMaterials = [];
    renderMaterials();
  }
}

function typeIcon(type) {
  if (type === 'pdf') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  if (type === 'image') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  if (type === 'video') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
  return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>';
}

function renderMaterials() {
  const shown = currentType === 'all' ? allMaterials : allMaterials.filter(m => m.file_type === currentType);
  [...materialsGrid.children].forEach(c => { if (c.id !== 'materialsEmpty') c.remove(); });

  if (shown.length === 0) {
    materialsEmpty.style.display = '';
    return;
  }
  materialsEmpty.style.display = 'none';

  shown.forEach(m => {
    const card = document.createElement('div');
    card.className = 'material-card';
    const thumb = m.thumbnail
      ? `<img src="${escapeHtml(m.thumbnail)}" alt="" loading="lazy" />`
      : `<span class="big-icon">${typeIcon(m.file_type)}</span>`;
    card.innerHTML = `
      <div class="material-thumb">
        ${thumb}
        <div class="type-icon">${typeIcon(m.file_type)}</div>
      </div>
      <div class="material-info">
        <h3>${escapeHtml(m.title)}</h3>
        <p>${escapeHtml(m.description || '')}</p>
        <div class="material-meta">
          <span class="material-cat">${escapeHtml(m.category || m.file_type)}</span>
          <span>${Number(m.downloads) || 0} downloads</span>
        </div>
      </div>`;
    card.addEventListener('click', () => openMaterial(m));
    materialsGrid.appendChild(card);
  });
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

document.querySelectorAll('#study .filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#study .filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentType = btn.dataset.type;
    renderMaterials();
  });
});

function openMaterial(m) {
  const user = window.getUser && window.getUser();
  const url = `${window.API_BASE.replace(/\/api$/, '')}/uploads/${encodeURIComponent(m.file_path).replace(/%2F/g, '/')}`;
  let viewer = '';
  if (m.file_type === 'pdf') viewer = `<iframe src="${url}#view=FitH" title="${escapeHtml(m.title)}"></iframe>`;
  else if (m.file_type === 'image') viewer = `<img src="${url}" alt="${escapeHtml(m.title)}" />`;
  else if (m.file_type === 'video') viewer = `<video src="${url}" controls preload="metadata"></video>`;

  modalBody.innerHTML = `
    <h3>${escapeHtml(m.title)}</h3>
    <div class="modal-desc">${escapeHtml(m.description || '')}</div>
    ${viewer}
    <div class="modal-actions">
      ${user
        ? '<button id="downloadBtn" class="btn btn-primary">Download</button>'
        : '<div style="color:var(--text-dim); font-size:14px;">Sign in with Google (above) to download this file.</div>'}
    </div>`;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (user) {
    document.getElementById('downloadBtn')?.addEventListener('click', async () => {
      const credential = window.getGoogleCredential && window.getGoogleCredential();
      if (!credential) {
        window.toast?.('Your sign-in session expired. Please sign in again.', 'error');
        return;
      }
      const button = document.getElementById('downloadBtn');
      button.disabled = true;
      try {
        const response = await fetch(window.API_BASE + '/materials/' + encodeURIComponent(m.id) + '/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential })
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || 'Download authorization failed');
        }
        const a = document.createElement('a');
        a.href = url;
        a.download = m.title || 'download';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (err) {
        window.toast?.(err.message || 'Could not authorize download.', 'error');
      } finally {
        if (button) button.disabled = false;
      }
    });
  }
}

window.addEventListener('auth:changed', () => {
  if (modal.classList.contains('open')) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
});

loadMaterials();
