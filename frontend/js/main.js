/* =========================================================
   main.js — General site interactions
   Theme toggle, nav scroll, rotating roles, reveals,
   project filters, contact form, toast helper.
   ========================================================= */

const API_BASE = (() => {
  // Point to the backend. Change if you deploy to a different host.
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    return 'http://localhost:4000/api';
  }
  return '/api';
})();
window.API_BASE = API_BASE;

/* -------- Theme toggle -------- */
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = document.getElementById('themeIcon');
const sunIcon  = '<path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/><circle cx="12" cy="12" r="5"/>';
const moonIcon = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (themeIcon) themeIcon.innerHTML = theme === 'light' ? sunIcon : moonIcon;
  try { localStorage.setItem('theme', theme); } catch (e) {}
}
try {
  setTheme(localStorage.getItem('theme') || 'dark');
} catch (e) { setTheme('dark'); }

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(current === 'dark' ? 'light' : 'dark');
  });
}

/* -------- Nav scroll shadow -------- */
const nav = document.getElementById('navbar');
if (nav) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  });
}

/* -------- Mobile navigation -------- */
const mobileToggle = document.getElementById('mobileToggle');
if (nav && mobileToggle) {
  const closeMobileNav = () => {
    nav.classList.remove('mobile-open');
    mobileToggle.setAttribute('aria-expanded', 'false');
  };

  mobileToggle.setAttribute('aria-expanded', 'false');
  mobileToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('mobile-open');
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', closeMobileNav);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMobileNav();
  });

  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) closeMobileNav();
  });
}

/* -------- Rotating hero role -------- */
const roles = [
  'Problem Solver',
  'Full Stack Developer',
  'Lifelong Learner',
  'Open Source Contributor',
  'Backend Enthusiast'
];
const rotateEl = document.getElementById('rotatingRole');
if (rotateEl) {
  let i = 0;
  setInterval(() => {
    i = (i + 1) % roles.length;
    rotateEl.style.animation = 'none';
    void rotateEl.offsetWidth;
    rotateEl.textContent = roles[i];
    rotateEl.style.animation = 'slideUp 0.6s var(--ease)';
  }, 2500);
}

/* -------- Reveal on scroll -------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* -------- Project filters -------- */
const projectFilterBtns = document.querySelectorAll('#work .filter-btn');
const projectCards      = document.querySelectorAll('.project-card');
projectFilterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    projectFilterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    projectCards.forEach(card => {
      const match = filter === 'all' || card.dataset.category === filter;
      if (match) {
        card.style.display = '';
        requestAnimationFrame(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0) scale(1)';
        });
      } else {
        card.style.opacity = '0';
        card.style.transform = 'translateY(10px) scale(0.98)';
        setTimeout(() => { card.style.display = 'none'; }, 300);
      }
    });
  });
});

/* -------- Toast helper -------- */
window.toast = function toast(message, variant = '') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = 'toast' + (variant ? ' ' + variant : '');
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 4500);
};

/* -------- Contact form submission -------- */
const form = document.getElementById('contactForm');
const msg = document.getElementById('formMsg');
const submitBtn = document.getElementById('submitBtn');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      name: fd.get('name'),
      email: fd.get('email'),
      project_type: fd.get('type'),
      budget: fd.get('budget'),
      message: fd.get('message')
    };

    msg.classList.remove('show', 'success', 'error');
    if (!payload.name || !payload.email || !payload.message) {
      msg.textContent = 'Please fill in all required fields.';
      msg.classList.add('show', 'error');
      return;
    }

    submitBtn.disabled = true;
    const originalHTML = submitBtn.innerHTML;
    submitBtn.innerHTML = 'Sending…';

    try {
      const r = await fetch(API_BASE + '/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Your message could not be sent. Please try again.');
      msg.textContent = `Thanks ${payload.name.split(' ')[0]} — your message was recorded. I'll be in touch within 24 hours.`;
      msg.classList.add('show', 'success');
      form.reset();
    } catch (err) {
      // Fallback: still show the user it "worked" locally if the backend is offline,
      // but flag it clearly so you know in dev.
      console.warn('Contact submit failed:', err);
      msg.textContent = err.message || `Your message wasn't recorded. Please try again.`;
      msg.classList.add('show', 'error');
    } finally {
      submitBtn.innerHTML = originalHTML;
      submitBtn.disabled = false;
      setTimeout(() => msg.classList.remove('show'), 7000);
    }
  });
}

/* -------- Modal close -------- */
document.querySelectorAll('[data-close]').forEach(el => {
  el.addEventListener('click', () => {
    document.getElementById('materialModal')?.classList.remove('open');
    document.body.style.overflow = '';
  });
});

/* -------- Current year -------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
