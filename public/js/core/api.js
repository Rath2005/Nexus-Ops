/**
 * @file api.js
 * @description Standard Fetch API wrapper with auto authorization header injection and retry mechanics.
 * On any unrecoverable 401, automatically redirects to /auth/login.
 */

const api = {
  /**
   * Perform an HTTP Request.
   * @param {string} url - API endpoint URL.
   * @param {object} [options={}] - Standard fetch options.
   * @returns {Promise<any>} Response JSON data payload.
   */
  async request(url, options = {}) {
    options.headers = options.headers || {};
    
    // Only set Content-Type to JSON if body is not FormData
    if (options.body && options.body instanceof FormData) {
      delete options.headers['Content-Type'];
    } else {
      options.headers['Content-Type'] = options.headers['Content-Type'] || 'application/json';
    }

    // Inject access token if available
    const token = window.auth?.getAccessToken();
    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      let response = await fetch(url, options);

      // ── Handle 401 Unauthorized ────────────────────────────────────────────
      // ── Handle 401 Unauthorized ────────────────────────────────────────────
if (response.status === 401) {

  // Authentication endpoints should handle their own 401 errors.
  // Do NOT try to refresh or redirect when logging in/registering.
  const isAuthRequest =
    url.startsWith('/api/auth/login') ||
    url.startsWith('/api/auth/register') ||
    url.startsWith('/api/auth/verify-2fa') ||
    url.startsWith('/api/auth/forgot-password') ||
    url.startsWith('/api/auth/reset-password');

  if (!isAuthRequest) {

    const refreshToken = window.auth?.getRefreshToken();

    if (refreshToken) {

      // Try to silently rotate the token once
      try {
        const newToken = await window.auth.rotateTokens();

        options.headers['Authorization'] = `Bearer ${newToken}`;

        // Retry original request
        response = await fetch(url, options);

        // If retry still fails with 401 → session is dead
        if (response.status === 401) {
          api._redirectToLogin();
          return;
        }

      } catch {
        // rotateTokens() already clears the session
        api._redirectToLogin();
        return;
      }

    } else {

      // No refresh token → session expired
      api._redirectToLogin();
      return;
    }
  }
}

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.message || 'API request failed',
          errors: data.errors || null,
          code: data.code || 'API_ERROR',
        };
      }

      return data;
    } catch (error) {
      // Don't log abort / navigation errors
      if (error?.name !== 'AbortError') {
        console.error(`[API Error] ${options.method || 'GET'} ${url}:`, error);
      }
      throw error;
    }
  },

  /** Clears the session and redirects to the login page. */
  _redirectToLogin() {
    window.auth?.clearSession();
    // Avoid redirect loop if already on an auth page
    if (!window.location.pathname.startsWith('/auth/')) {
      window.location.href = '/auth/login?reason=session_expired';
    }
  },

  get(url, options = {}) {
    return this.request(url, { ...options, method: 'GET' });
  },

  post(url, body, options = {}) {
    return this.request(url, {
      ...options,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  put(url, body, options = {}) {
    return this.request(url, {
      ...options,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  patch(url, body, options = {}) {
    return this.request(url, {
      ...options,
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  delete(url, options = {}) {
    return this.request(url, { ...options, method: 'DELETE' });
  },
};

window.api = api;
