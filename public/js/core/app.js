/**
 * @file app.js
 * @description Main application controller: theme, breadcrumb, routing init, socket.
 */

document.addEventListener('DOMContentLoaded', () => {

  // ── 1. Theme Handler ─────────────────────────────────────────────────────────
  // Key is 'opspilot_theme'. The inline script in <head> already applied it,
  // but we also sync the icon here.
  const syncThemeIcon = () => {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const icon = document.getElementById('theme-icon');
    if (icon) icon.className = theme === 'dark' ? 'bi bi-moon-stars-fill' : 'bi bi-sun-fill';
  };
  syncThemeIcon();

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#theme-toggle');
    if (btn) {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('opspilot_theme', next);
      syncThemeIcon();
    }
  });

  // ── 2. Dynamic Breadcrumb ────────────────────────────────────────────────────
  const pageMap = {
    '/dashboard':  { title: 'Dashboard',       crumb: 'Dashboard' },
    '/employees':  { title: 'Employees',        crumb: 'People / Employees' },
    '/hr':         { title: 'HR & Leaves',      crumb: 'People / HR & Leaves' },
    '/chat':       { title: 'Team Chat',        crumb: 'People / Team Chat' },
    '/projects':   { title: 'Projects & Tasks', crumb: 'Work / Nexus Ops / Projects' },
    '/calendar':   { title: 'Calendar',         crumb: 'Work / Calendar' },
    '/finance':    { title: 'Finance',          crumb: 'Finance & Ops / Finance' },
    '/inventory':  { title: 'Inventory',        crumb: 'Finance & Ops / Inventory' },
    '/assets':     { title: 'Assets',           crumb: 'Finance & Ops / Assets' },
    '/settings':   { title: 'Settings',         crumb: 'System / Settings' },
    '/profile':    { title: 'My Profile',       crumb: 'Profile' },
    '/reports':    { title: 'Reports',          crumb: 'Reports' },
    '/notifications': { title: 'Notifications', crumb: 'Notifications' },
  };

  function updateBreadcrumb() {
    const path = window.location.pathname;
    // Match by prefix so /employees/123 → employees entry
    const key = Object.keys(pageMap).find(k => path === k || (k !== '/dashboard' && path.startsWith(k)));
    const info = key ? pageMap[key] : { title: 'Nexus Ops', crumb: 'Home' };

    const titleEl = document.getElementById('page-title');
    const crumbEl = document.getElementById('breadcrumb');
    if (titleEl) titleEl.textContent = info.title;
    if (crumbEl) {
      const parts = info.crumb.split(' / ');
      crumbEl.innerHTML = parts.map((p, i) =>
        i < parts.length - 1
          ? `<li class="breadcrumb-item"><span>${p}</span></li>`
          : `<li class="breadcrumb-item active">${p}</li>`
      ).join('');
    }
  }
  updateBreadcrumb();

  // ── 3. Route Registration & Init ────────────────────────────────────────────
  window.router?.register('/dashboard', () => {
    if (window.dashboard?.init) window.dashboard.init();
  });

  window.router?.register('*', () => {
    // No-op fallback — server handles all page rendering
  });

  window.router?.init();

  // ── 4. Connect Socket if Authenticated ──────────────────────────────────────
  if (window.auth?.isAuthenticated()) {
    window.socket?.connect();
  }
});
