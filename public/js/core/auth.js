/**
 * @file auth.js
 * @description Local session token management and JWT refresh coordinator.
 */

const AUTH_KEY = 'opspilot_tokens';
const USER_KEY = 'opspilot_user';

const auth = {
  /**
   * Save session tokens and user state to local storage.
   * @param {string} accessToken
   * @param {string} refreshToken
   * @param {object} user
   */
  setSession(accessToken, refreshToken, user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ accessToken, refreshToken }));
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  /**
   * Clear local session keys and remove cookies.
   */
  clearSession() {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
  },

  /**
   * Get the current access token.
   * @returns {string|null}
   */
  getAccessToken() {
    const tokens = localStorage.getItem(AUTH_KEY);
    return tokens ? JSON.parse(tokens).accessToken : null;
  },

  /**
   * Get the current refresh token.
   * @returns {string|null}
   */
  getRefreshToken() {
    const tokens = localStorage.getItem(AUTH_KEY);
    return tokens ? JSON.parse(tokens).refreshToken : null;
  },

  /**
   * Get the current user profile.
   * @returns {object|null}
   */
  getUser() {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  /**
   * Check if user is authenticated.
   * @returns {boolean}
   */
  isAuthenticated() {
    return !!this.getAccessToken();
  },

  /**
   * Perform JWT token rotation with the server.
   * @returns {Promise<string>} The new access token.
   */
  async rotateTokens() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) throw new Error('No refresh token available');

    try {
      const response = await fetch('/api/auth/refresh-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        this.clearSession();
        throw new Error('Session expired');
      }

      const { accessToken, refreshToken: newRefreshToken } = resData.data;
      const user = this.getUser();
      this.setSession(accessToken, newRefreshToken || refreshToken, user);
      return accessToken;
    } catch (error) {
      this.clearSession();
      throw error; // Let api.js handle the redirect via _redirectToLogin()
    }
  },
  /**
   * Alias for setSession — used by login/register pages.
   * Accepts (accessToken, user) since refresh token is handled via httpOnly cookie.
   * @param {string} accessToken
   * @param {object} user
   */
  setToken(accessToken, user) {
    const tokens = localStorage.getItem(AUTH_KEY);
    const existing = tokens ? JSON.parse(tokens) : {};
    this.setSession(accessToken, existing.refreshToken || null, user);
  },

  /**
   * Log the user out and redirect to login page.
   */
  logout() {
    this.clearSession();
    window.location.href = '/auth/login';
  },
};

window.auth = auth;
