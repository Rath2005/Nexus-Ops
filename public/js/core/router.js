/**
 * @file router.js
 * @description Client-side view loader/router.
 * Loads dynamic views inside EJS dashboard layouts asynchronously.
 */

const router = {
  routes: {},

  /**
   * Register a route path with a handler function.
   * @param {string} path - The URL path pattern.
   * @param {Function} handler - View initializer.
   */
  register(path, handler) {
    this.routes[path] = handler;
  },

  /**
   * Initialize routing, capturing link clicks and history changes.
   */
  init() {
    // Intercept clicks on links with data-link attribute
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-link]');
      if (target) {
        const url = target.getAttribute('href');
        // Only intercept if we have a registered client-side handler for this path
        if (this.routes[url] || url === '/') {
          e.preventDefault();
          this.navigate(url);
        }
      }
    });

    // Handle browser back/forward buttons
    window.addEventListener('popstate', () => {
      this.resolve(window.location.pathname);
    });

    // Resolve initial page load path
    this.resolve(window.location.pathname);
  },

  /**
   * Navigate to a path programmatically.
   * @param {string} path - Target path.
   */
  navigate(path) {
    if (window.location.pathname === path) return;
    window.history.pushState({}, '', path);
    this.resolve(path);
  },

  /**
   * Resolve a path and execute its registered loader.
   * @param {string} path - Current pathname.
   */
  resolve(path) {
    // Check if user is authenticated. If not on auth page, redirect to login
    const isAuthPage = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'].some(p => path.startsWith(p));

    if (!window.auth?.isAuthenticated() && !isAuthPage) {
      window.location.href = '/auth/login';
      return;
    }

    if (window.auth?.isAuthenticated() && isAuthPage) {
      window.location.href = '/magazine/dashboard';
      return;
    }

    // Default route mapping
    const cleanPath = path === '/' ? '/magazine' : path;
    const handler = this.routes[cleanPath] || this.routes['*'];

    if (handler) {
      handler();
    } else {
      console.warn(`No client route handler registered for: ${cleanPath}`);
    }
  },
};

window.router = router;
