/* =========================================================
   materials.js — Study materials gallery
   File previews/downloads are streamed only after sign-in.
   ========================================================= */

const materialsGrid = document.getElementById('materialsGrid');
const materialsEmpty = document.getElementById('materialsEmpty');
const modal = document.getElementById('materialModal');
const modalBody = document.getElementById('modalBody');

let allMaterials = [];
let currentType = 'all';
let activeObjectUrl = null;

async function loadMaterials() {
  try {
    const response = await fetch(window.API_BASE + '/materials');
    if (!response.ok) throw new Error('Could not load materials');
    allMaterials = await response.json();
    renderMaterials();
  } catch (error) {
    console.warn('Materials fetch failed:', error);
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
  const shown = currentType === 'all' ? allMaterials : allMaterials.filter(item => item.file_type === currentType);
  [...materialsGrid.children].forEach(child => { if (child.id !== 'materialsEmpty') child.remove(); });

  if (!shown.length) {
    materialsEmpty.style.display = '';
    return;
  }
  materialsEmpty.style.display = 'none';

  shown.forEach(item => {
    const card = document.createElement('div');
    card.className = 'material-card';
    const thumb = item.thumbnail
      ? '<img src="' + escapeHtml(item.thumbnail) + '" alt="" loading="lazy" />'
      : '<span class="big-icon">' + typeIcon(item.file_type) + '</span>';
    card.innerHTML = '<div class="material-thumb">' + thumb +
      '<div class="type-icon">' + typeIcon(item.file_type) + '</div></div>' +
      '<div class="material-info"><h3>' + escapeHtml(item.title) + '</h3>' +
      '<p>' + escapeHtml(item.description || '') + '</p>' +
      '<div class="material-meta"><span class="material-cat">' +
      escapeHtml(item.category || item.file_type) + '</span><span>' +
      (Number(item.downloads) || 0) + ' downloads</span></div></div>';
    card.addEventListener('click', () => openMaterial(item));
    materialsGrid.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

document.querySelectorAll('#study .filter-btn').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('#study .filter-btn').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    currentType = button.dataset.type;
    renderMaterials();
  });
});

function closeModal() {
  modal.classList.remove('open');
  document.body.style.overflow = '';
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = null;
}

async function openMaterial(item) {
  const user = window.getUser && window.getUser();
  const credential = window.getGoogleCredential && window.getGoogleCredential();
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (!user || !credential) {
    modalBody.innerHTML = '<h3>' + escapeHtml(item.title) + '</h3>' +
      '<p class="modal-desc">Please sign in with Google to preview or download this material.</p>';
    return;
  }

  modalBody.innerHTML = '<h3>' + escapeHtml(item.title) + '</h3><p class="modal-desc">Loading secure preview…</p>';
  try {
    const response = await fetch(window.API_BASE + '/materials/' + encodeURIComponent(item.id) + '/file', {
      headers: { Authorization: 'Bearer ' + credential }
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Could not load this material');
    }

    const blob = await response.blob();
    if (!modal.classList.contains('open')) return;
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = URL.createObjectURL(blob);

    let viewer = '';
    if (item.file_type === 'pdf') viewer = '<iframe src="' + activeObjectUrl + '#view=FitH" title="' + escapeHtml(item.title) + '"></iframe>';
    else if (item.file_type === 'image') viewer = '<img src="' + activeObjectUrl + '" alt="' + escapeHtml(item.title) + '" />';
    else if (item.file_type === 'video') viewer = '<video src="' + activeObjectUrl + '" controls preload="metadata"></video>';

    modalBody.innerHTML = '<h3>' + escapeHtml(item.title) + '</h3>' +
      '<div class="modal-desc">' + escapeHtml(item.description || '') + '</div>' +
      viewer + '<div class="modal-actions"><button id="downloadBtn" class="btn btn-primary">Download</button></div>';

    document.getElementById('downloadBtn')?.addEventListener('click', async () => {
      const button = document.getElementById('downloadBtn');
      button.disabled = true;
      try {
        const logResponse = await fetch(window.API_BASE + '/materials/' + encodeURIComponent(item.id) + '/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential })
        });
        if (!logResponse.ok) {
          const error = await logResponse.json().catch(() => ({}));
          throw new Error(error.error || 'Download authorization failed');
        }
        const anchor = document.createElement('a');
        anchor.href = activeObjectUrl;
        anchor.download = item.title || 'study-material';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } catch (error) {
        window.toast?.(error.message || 'Could not download material.', 'error');
      } finally {
        if (button) button.disabled = false;
      }
    });
  } catch (error) {
    modalBody.innerHTML = '<h3>' + escapeHtml(item.title) + '</h3>' +
      '<p class="modal-desc">' + escapeHtml(error.message || 'Could not load this material') + '</p>';
  }
}

window.addEventListener('auth:changed', closeModal);
document.querySelectorAll('[data-close]').forEach(element => element.addEventListener('click', closeModal));
loadMaterials();
