import { Server } from 'socket.io';
import Product from '../models/Product.model.js';
import ChatMessage from '../models/ChatMessage.model.js';
import { buildRoomId } from '../utils/chatRoom.js';

async function validateProductChat(productId, userId, peerUserId) {
  const u = String(userId);
  const p = String(peerUserId);
  if (!productId || !u || !p || u === p) return null;

  const product = await Product.findById(productId).lean();
  if (!product) return null;

  const sellerId = String(product.ownerId);
  if (sellerId !== u && sellerId !== p) return null;

  return product;
}

export function attachChatSocket(httpServer) {
  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:3001'],
      methods: ['GET', 'POST'],
      credentials: true
    },
    transports: ['polling', 'websocket'],
    allowEIO3: true
  });

  io.on('connection', (socket) => {
    const userId = String(socket.handshake.query.userId || '');
    console.log('Socket connected:', socket.id, 'User:', userId);
    
    if (!userId) {
      console.log('Disconnecting - no userId');
      socket.disconnect(true);
      return;
    }

    // Join global user notification room
    socket.join(`user:${userId}`);
    console.log(`Socket joined user notify room: user:${userId}`);

    socket.on('join_user_notifications', (uid) => {
      if (uid && String(uid) === userId) {
        socket.join(`user:${userId}`);
        console.log(`Forced join for user notifications: user:${uid}`);
      }
    });

    socket.on('join_product_chat', async ({ productId, peerUserId }) => {
      console.log('Join chat:', { productId, userId, peerUserId });
      const product = await validateProductChat(productId, userId, peerUserId);
      if (!product) {
        console.log('Cannot join chat - validation failed');
        socket.emit('chat_error', { message: 'Cannot join this chat' });
        return;
      }
      const roomId = buildRoomId(productId, userId, peerUserId);
      socket.join(roomId);
      console.log('Joined room:', roomId);
      socket.emit('joined_chat', { roomId });
    });

    socket.on('send_message', async ({ productId, peerUserId, text, messageType = 'text', fileUrl }) => {
      console.log('Send message:', { productId, peerUserId, text, senderId: userId, messageType, fileUrl });
      const product = await validateProductChat(productId, userId, peerUserId);
      if (!product) {
        console.log('Cannot send - validation failed');
        socket.emit('chat_error', { message: 'Cannot send in this chat' });
        return;
      }

      const body = typeof text === 'string' ? text.trim() : '';
      if (!body && !fileUrl) {
        socket.emit('chat_error', { message: 'Message cannot be empty' });
        return;
      }

      const roomId = buildRoomId(productId, userId, peerUserId);
      console.log('Sending to room:', roomId);
      try {
        const doc = await ChatMessage.create({
          roomId,
          productId: String(productId),
          senderId: userId,
          text: body.slice(0, 2000),
          messageType,
          fileUrl
        });
        const payload = {
          _id: doc._id,
          roomId: doc.roomId,
          productId: doc.productId,
          senderId: doc.senderId,
          text: doc.text,
          messageType: doc.messageType,
          fileUrl: doc.fileUrl,
          createdAt: doc.createdAt,
          productTitle: product.ProductName || 'Product',
          senderName: 'Someone' 
        };
        console.log('Broadcasting message to room:', roomId, payload);
        io.to(roomId).emit('new_message', payload);

        // Global notification to the recipient
        const recipientId = String(userId) === String(product.ownerId) 
          ? String(peerUserId) 
          : String(product.ownerId);
        
        console.log('Global notification to:', `user:${recipientId}`);
        io.to(`user:${recipientId}`).emit('new_message', payload);
      } catch (err) {
        console.error('send_message save error:', err);
        socket.emit('chat_error', { message: 'Failed to save message' });
      }
    });

    socket.on('leave_product_chat', ({ productId, peerUserId }) => {
      const roomId = buildRoomId(productId, userId, peerUserId);
      console.log('Leaving room:', roomId);
      socket.leave(roomId);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', socket.id, reason);
    });
  });

  return io;
}
