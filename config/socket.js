/**
 * @file socket.js
 * @description Socket.IO server initialization and namespace configuration.
 * Handles real-time connections with JWT authentication on the socket handshake.
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const Project = require('../models/Project');

let io = null;
const voiceRooms = {};

/**
 * Initialize Socket.IO with the HTTP server.
 * @param {import('http').Server} httpServer - The Node HTTP server instance.
 * @returns {import('socket.io').Server}
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || true,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // ── JWT Authentication Middleware ───────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers['authorization']?.split(' ')[1];
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  // ── Default Namespace ───────────────────────────────────────────────────
  io.on('connection', (socket) => {
    const userId = socket.user?.id;
    logger.info(`⚡ Socket connected: ${socket.id} (User: ${userId})`);

    // Auto-join user to their personal room for targeted notifications
    if (userId) {
      socket.join(`user:${userId}`);
    }

    // Join company room for company-wide broadcasts
    if (socket.user?.company) {
      socket.join(`company:${socket.user.company}`);
    }

    // ── Notification Read Acknowledgement ──────────────────────────────
    socket.on('notification:read', (notificationId) => {
      logger.info(`Notification ${notificationId} marked read by user ${userId}`);
    });

    // ── Join a project collaboration room ──────────────────────────────
    // Never allow an arbitrary authenticated user to join an arbitrary
    // Socket.IO room. Membership is checked against MongoDB first.
    socket.on('room:join', async (roomId, ack) => {
      try {
        if (!roomId || !String(roomId).startsWith('project:')) {
          return ack?.({ success: false, message: 'Invalid project room.' });
        }

        const projectId = String(roomId).replace('project:', '');
        const project = await Project.findOne({
          _id: projectId,
          company: socket.user?.company,
          roomEnabled: true,
          roomMembers: { $elemMatch: { user: socket.user?.id } },
        }).select('_id name');

        if (!project) {
          return ack?.({ success: false, message: 'You are not a member of this project room.' });
        }

        socket.join(`project:${project._id}`);
        logger.info(`Socket ${socket.id} joined project room: ${project._id}`);
        ack?.({ success: true, projectId: project._id.toString() });
      } catch (err) {
        logger.error(`Project room join failed: ${err.message}`);
        ack?.({ success: false, message: 'Unable to join project room.' });
      }
    });

    socket.on('room:leave', (roomId) => {
      if (String(roomId).startsWith('project:')) {
        socket.leave(roomId);
      }
    });

    // ── Voice Calls (WebRTC signaling) ─────────────────────────────────
    socket.on('voice:join', ({ roomId }) => {
      if (!roomId) return;
      socket.join(roomId);
      
      if (!voiceRooms[roomId]) {
        voiceRooms[roomId] = [];
      }
      
      // Prevent duplicate entries for the same socket connection
      const exists = voiceRooms[roomId].find(u => u.socketId === socket.id);
      if (!exists) {
        voiceRooms[roomId].push({
          socketId: socket.id,
          userId: socket.user?.id,
          user: {
            fullName: socket.user?.fullName || 'User',
            avatar: socket.user?.avatar || null
          },
          muted: false,
          camera: false
        });
      }

      logger.info(`🗣️ User ${socket.user?.fullName || userId} joined voice room: ${roomId}`);
      
      // Notify other members already in the room
      socket.to(roomId).emit('voice:user-joined', {
        socketId: socket.id,
        user: {
          fullName: socket.user?.fullName || 'User',
          avatar: socket.user?.avatar || null
        },
        muted: false,
        camera: false
      });

      // Send the list of existing active users in the voice room back to the joiner
      const currentUsers = voiceRooms[roomId].filter(u => u.socketId !== socket.id);
      socket.emit('voice:current-users', currentUsers);
    });

    socket.on('voice:signal', ({ to, signal }) => {
      io.to(to).emit('voice:signal', {
        from: socket.id,
        signal
      });
    });

    socket.on('voice:mute-state', ({ roomId, muted }) => {
      if (!roomId || !voiceRooms[roomId]) return;
      
      const user = voiceRooms[roomId].find(u => u.socketId === socket.id);
      if (user) {
        user.muted = muted;
        socket.to(roomId).emit('voice:mute-state-change', {
          socketId: socket.id,
          muted
        });
      }
    });

    socket.on('voice:camera-state', ({ roomId, camera }) => {
      if (!roomId || !voiceRooms[roomId]) return;
      
      const user = voiceRooms[roomId].find(u => u.socketId === socket.id);
      if (user) {
        user.camera = camera;
        socket.to(roomId).emit('voice:camera-state-change', {
          socketId: socket.id,
          camera
        });
      }
    });

    const leaveVoiceRoom = (roomId) => {
      if (!roomId || !voiceRooms[roomId]) return;
      
      voiceRooms[roomId] = voiceRooms[roomId].filter(u => u.socketId !== socket.id);
      socket.to(roomId).emit('voice:user-left', { socketId: socket.id });
      socket.leave(roomId);

      if (voiceRooms[roomId].length === 0) {
        delete voiceRooms[roomId];
      }
      logger.info(`🗣️ User ${socket.user?.fullName || userId} left voice room: ${roomId}`);
    };

    socket.on('voice:leave', ({ roomId }) => {
      leaveVoiceRoom(roomId);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`⚡ Socket disconnected: ${socket.id} (Reason: ${reason})`);
      
      // Clean up user from all active voice rooms on disconnect
      Object.keys(voiceRooms).forEach(roomId => {
        const inRoom = voiceRooms[roomId].some(u => u.socketId === socket.id);
        if (inRoom) {
          leaveVoiceRoom(roomId);
        }
      });
    });
  });

  logger.info('✅ Socket.IO initialized.');
  return io;
};

/**
 * Get the initialized Socket.IO instance.
 * @returns {import('socket.io').Server}
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initSocket first.');
  }
  return io;
};

/**
 * Emit a notification to a specific user's socket room.
 * @param {string} userId - The target user's ID.
 * @param {string} event - Event name.
 * @param {object} data - Event payload.
 */
const emitToUser = (userId, event, data) => {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
};

/**
 * Emit an event to all users in a company.
 * @param {string} companyId - The target company's ID.
 * @param {string} event - Event name.
 * @param {object} data - Event payload.
 */
const emitToCompany = (companyId, event, data) => {
  if (!io) return;
  io.to(`company:${companyId}`).emit(event, data);
};

/**
 * Emit an event to all members of a specific room (project, task, etc.).
 * @param {string} roomId - The room identifier.
 * @param {string} event - Event name.
 * @param {object} data - Event payload.
 */
const emitToRoom = (roomId, event, data) => {
  if (!io) return;
  io.to(roomId).emit(event, data);
};

module.exports = { initSocket, getIO, emitToUser, emitToCompany, emitToRoom };
