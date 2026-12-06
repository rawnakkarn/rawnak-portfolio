/* =========================================================
   auth.js — Google Sign-In handling
   Uses Google Identity Services (GIS) to get a credential,
   then sends it to our backend for verification + session.
   ========================================================= */

const AUTH_KEY = 'rk_portfolio_user';

/* Called by GSI once the user picks an account / signs in */
window.handleGoogleCredential = async function handleGoogleCredential(response) {
  try {
    const r = await fetch(window.API_BASE + '/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: response.credential })
    });
    if (!r.ok) throw new Error('Auth failed');
    const user = await r.json();
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    renderAuthedUser(user);
    window.toast?.(`Welcome ${user.name.split(' ')[0]} — study materials unlocked.`, 'success');
    window.dispatchEvent(new CustomEvent('auth:changed'));
  } catch (err) {
    console.error(err);
    window.toast?.(`Sign-in failed. Check the backend is running.`, 'error');
  }
};

function getUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); }
  catch (e) { return null; }
}
window.getUser = getUser;

function renderAuthedUser(user) {
  const signInBtn = document.querySelector('.g_id_signin');
  const box = document.getElementById('authUser');
  const avatar = document.getElementById('authAvatar');
  const name = document.getElementById('authName');
  const email = document.getElementById('authEmail');
  if (signInBtn) signInBtn.style.display = 'none';
  if (box) box.style.display = 'flex';
  if (avatar) avatar.src = user.picture || '';
  if (name) name.textContent = user.name || '';
  if (email) email.textContent = user.email || '';
}

function renderAnonymous() {
  const signInBtn = document.querySelector('.g_id_signin');
  const box = document.getElementById('authUser');
  if (signInBtn) signInBtn.style.display = '';
  if (box) box.style.display = 'none';
}

/* Sign out */
document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'authSignOut') {
    localStorage.removeItem(AUTH_KEY);
    renderAnonymous();
    window.toast?.('Signed out.');
    window.dispatchEvent(new CustomEvent('auth:changed'));
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }
  }
});

/* Restore on page load */
window.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (user) renderAuthedUser(user);
});
