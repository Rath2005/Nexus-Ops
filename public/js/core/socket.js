/**
 * @file socket.js
 * @description Client-side Socket.IO coordinator.
 */

const socketClient = {
  socket: null,

  /**
   * Connect to Socket.IO server.
   */
  connect() {
    const token = window.auth?.getAccessToken();
    if (!token) return;

    // Load socket.io script dynamically if not loaded
    if (typeof io === 'undefined') {
      console.warn('Socket.IO client library not loaded. Realtime updates disabled.');
      return;
    }

    this.socket = io({
      auth: { token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log(`[Socket] Connected: ${this.socket.id}`);
    });

    // Realtime notification listener
    this.socket.on('notification:new', (notification) => {
      console.log('[Socket] New notification:', notification);
      if (window.notifications?.renderToast) {
        window.notifications.renderToast(notification);
      }
    });

    this.socket.on('connect_error', (err) => {
      console.error('[Socket] Connection failed:', err.message);
    });

    this.socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
    });
  },

  /**
   * Disconnect from socket.
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  },
};

window.socket = socketClient;
