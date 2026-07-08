const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*', // Allow connections from Vite/any client during development
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'task_chat_brutal_jwt_secret_key_12345';

// Middlewares
app.use(cors());
app.use(express.json());

// Bind routes
app.use('/api/auth', require('./controllers/auth'));
app.use('/api/users', require('./controllers/users'));
app.use('/api/messages', require('./controllers/messages'));

// Basic health check route
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    database: db.isMongo() ? 'MongoDB' : 'Local JSON File DB'
  });
});

// Socket.IO Connection state: Map<userId, Set<socketId>>
const onlineUsers = new Map();

// Socket authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.userId;
  console.log(`[Socket] User connected: ${userId} (Socket ID: ${socket.id})`);

  // Add socket ID to online users map
  if (!onlineUsers.has(userId)) {
    onlineUsers.set(userId, new Set());
    // Broadcast user-online event only when transitioning from offline
    io.emit('user-online', userId);
  }
  onlineUsers.get(userId).add(socket.id);

  // Send current list of online user IDs to the newly connected user
  socket.emit('online-users', Array.from(onlineUsers.keys()));

  // Listen for real-time messages
  socket.on('send-message', async (data) => {
    const { recipientId, content } = data;
    if (!recipientId || !content) return;

    try {
      // Save message to database
      const msg = await db.Message.create({
        sender: userId,
        recipient: recipientId,
        content: content
      });

      // Emit back confirmation to all sender's active sockets (multi-tab sync)
      const senderSockets = onlineUsers.get(userId);
      if (senderSockets) {
        senderSockets.forEach((sId) => {
          io.to(sId).emit('message-sent', msg);
        });
      }

      // Emit message to recipient sockets if they are online
      const recipientSockets = onlineUsers.get(recipientId);
      if (recipientSockets) {
        recipientSockets.forEach((sId) => {
          io.to(sId).emit('receive-message', msg);
        });
      }
    } catch (err) {
      console.error('[Socket] Error saving/sending message:', err);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Listen for typing events
  socket.on('typing-start', (data) => {
    const { recipientId } = data;
    const recipientSockets = onlineUsers.get(recipientId);
    if (recipientSockets) {
      recipientSockets.forEach((sId) => {
        io.to(sId).emit('user-typing', { userId, isTyping: true });
      });
    }
  });

  socket.on('typing-stop', (data) => {
    const { recipientId } = data;
    const recipientSockets = onlineUsers.get(recipientId);
    if (recipientSockets) {
      recipientSockets.forEach((sId) => {
        io.to(sId).emit('user-typing', { userId, isTyping: false });
      });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`[Socket] User disconnected: ${userId} (Socket ID: ${socket.id})`);
    
    const userSockets = onlineUsers.get(userId);
    if (userSockets) {
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        onlineUsers.delete(userId);
        // Broadcast user-offline event when all sockets for this user are gone
        io.emit('user-offline', userId);
      }
    }
  });
});

// Initialize DB and then start Server
db.connect().then(() => {
  server.listen(PORT, () => {
    console.log(`[Server] Real-time Brutalist Chat server running on port ${PORT}`);
  });
});
