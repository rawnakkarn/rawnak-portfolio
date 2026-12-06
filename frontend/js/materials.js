/* =========================================================
   materials.js — Study materials gallery
   Fetches public materials list, filters, opens preview modal,
   requires auth to download.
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
    // Keep the empty-state banner visible — tells the user the backend is off.
    allMaterials = [];
    renderMaterials();
  }
}

function typeIcon(type) {
  if (type === 'pdf')   return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  if (type === 'image') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  if (type === 'video') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
  return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>';
}

function renderMaterials() {
  const shown = currentType === 'all'
    ? allMaterials
    : allMaterials.filter(m => m.file_type === currentType);

  // clear everything except the empty-state node
  [...materialsGrid.children].forEach(c => {
    if (c.id !== 'materialsEmpty') c.remove();
  });

  if (shown.length === 0) {
    materialsEmpty.style.display = '';
    return;
  }
  materialsEmpty.style.display = 'none';

  shown.forEach(m => {
    const card = document.createElement('div');
    card.className = 'material-card';
    const thumb = m.thumbnail
      ? `<img src="${m.thumbnail}" alt="" loading="lazy" />`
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
          <span>${m.downloads || 0} downloads</span>
        </div>
      </div>`;
    card.addEventListener('click', () => openMaterial(m));
    materialsGrid.appendChild(card);
  });
}

function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ---- Material filters ---- */
document.querySelectorAll('#study .filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#study .filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentType = btn.dataset.type;
    renderMaterials();
  });
});

/* ---- Open material in modal ---- */
function openMaterial(m) {
  const user = window.getUser && window.getUser();
  const url = `${window.API_BASE.replace(/\/api$/, '')}/uploads/${m.file_path}`;
  let viewer = '';
  if (m.file_type === 'pdf') {
    viewer = `<iframe src="${url}#view=FitH" title="${escapeHtml(m.title)}"></iframe>`;
  } else if (m.file_type === 'image') {
    viewer = `<img src="${url}" alt="${escapeHtml(m.title)}" />`;
  } else if (m.file_type === 'video') {
    viewer = `<video src="${url}" controls preload="metadata"></video>`;
  }

  modalBody.innerHTML = `
    <h3>${escapeHtml(m.title)}</h3>
    <div class="modal-desc">${escapeHtml(m.description || '')}</div>
    ${viewer}
    <div class="modal-actions">
      ${user
        ? `<button id="downloadBtn" class="btn btn-primary">Download</button>`
        : `<div style="color:var(--text-dim); font-size:14px;">Sign in with Google (above) to download this file.</div>`
      }
    </div>`;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (user) {
    document.getElementById('downloadBtn')?.addEventListener('click', async () => {
      try {
        // log the download server-side
        await fetch(window.API_BASE + '/materials/' + m.id + '/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ google_id: user.google_id })
        });
      } catch (e) { /* non-fatal */ }
      const a = document.createElement('a');
      a.href = url;
      a.download = m.title;
      a.click();
    });
  }
}

/* ---- React to auth changes ---- */
window.addEventListener('auth:changed', () => {
  // if the user has a modal open, refresh its actions
  if (modal.classList.contains('open')) {
    // easiest: close it so they re-open
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
});

/* ---- Init ---- */
loadMaterials();
