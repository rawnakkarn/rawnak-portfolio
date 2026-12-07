/* =========================================================
   auth.js — Google Sign-In handling
   ========================================================= */

const AUTH_KEY = 'rk_portfolio_user';
const AUTH_CREDENTIAL_KEY = 'rk_google_credential';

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
    // Keep the short-lived ID token only for this browser tab/session.
    sessionStorage.setItem(AUTH_CREDENTIAL_KEY, response.credential);
    renderAuthedUser(user);
    window.toast?.(`Welcome ${(user.name || 'there').split(' ')[0]} — study materials unlocked.`, 'success');
    window.dispatchEvent(new CustomEvent('auth:changed'));
  } catch (err) {
    console.error(err);
    window.toast?.('Sign-in failed. Check the backend is running.', 'error');
  }
};

function getUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); }
  catch (e) { return null; }
}
window.getUser = getUser;
window.getGoogleCredential = () => sessionStorage.getItem(AUTH_CREDENTIAL_KEY);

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

document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'authSignOut') {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_CREDENTIAL_KEY);
    renderAnonymous();
    window.toast?.('Signed out.');
    window.dispatchEvent(new CustomEvent('auth:changed'));
    if (window.google?.accounts?.id) window.google.accounts.id.disableAutoSelect();
  }
});

window.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (user && getGoogleCredential()) renderAuthedUser(user);
  else {
    localStorage.removeItem(AUTH_KEY);
    renderAnonymous();
  }
});
