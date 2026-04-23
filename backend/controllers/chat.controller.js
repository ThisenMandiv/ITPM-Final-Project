import Product from '../models/Product.model.js';
import ChatMessage from '../models/ChatMessage.model.js';
import User from '../models/user.model.js';
import { buildRoomId } from '../utils/chatRoom.js';

function peerFromRoomId(roomId, currentUserId) {
  const parts = String(roomId).split(':');
  if (parts.length < 4) return null;
  const a = parts[2];
  const b = parts[3];
  return String(a) === String(currentUserId) ? b : a;
}

async function validateProductChat(productId, userId, peerUserId) {
  const u = String(userId);
  const p = String(peerUserId);
  if (!productId || !u || !p || u === p) {
    return { ok: false, status: 400, message: 'Invalid chat parameters' };
  }

  const product = await Product.findById(productId).lean();
  if (!product) {
    return { ok: false, status: 404, message: 'Product not found' };
  }

  const sellerId = String(product.ownerId);
  if (sellerId !== u && sellerId !== p) {
    return { ok: false, status: 403, message: 'You must be part of this conversation' };
  }

  return { ok: true, product };
}

export const getChatHistory = async (req, res) => {
  try {
    const { productId, peerUserId, userId } = req.query;

    const check = await validateProductChat(productId, userId, peerUserId);
    if (!check.ok) {
      return res.status(check.status).json({ message: check.message });
    }

    const roomId = buildRoomId(productId, userId, peerUserId);
    const messages = await ChatMessage.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(300)
      .lean();

    res.json(messages);
  } catch (error) {
    console.error('getChatHistory error:', error);
    res.status(500).json({ message: error.message });
  }
};

/** For listing owner: buyers who have chatted about this product */
export const getProductThreads = async (req, res) => {
  try {
    const { productId, userId } = req.query;
    if (!productId || !userId) {
      return res.status(400).json({ message: 'productId and userId are required' });
    }

    const product = await Product.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (String(product.ownerId) !== String(userId)) {
      return res.status(403).json({ message: 'Only the seller can view these threads' });
    }

    const rooms = await ChatMessage.aggregate([
      { $match: { productId: String(productId) } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$roomId',
          lastMessage: { $first: '$text' },
          lastAt: { $first: '$createdAt' }
        }
      },
      { $sort: { lastAt: -1 } }
    ]);

    const rawThreads = rooms
      .map((r) => {
        const peerUserId = peerFromRoomId(r._id, userId);
        if (!peerUserId || String(peerUserId) === String(userId)) return null;
        return { peerUserId, lastMessage: r.lastMessage, lastAt: r.lastAt };
      })
      .filter(Boolean);

    // Resolve buyer names
    const buyerIds = rawThreads.map((t) => t.peerUserId);
    const buyers = await User.find({ _id: { $in: buyerIds } }).select('name').lean();
    const buyerNameMap = {};
    buyers.forEach((b) => { buyerNameMap[String(b._id)] = b.name; });

    const threads = rawThreads.map((t) => ({
      peerUserId: t.peerUserId,
      buyerName: buyerNameMap[t.peerUserId] || `Buyer ${String(t.peerUserId).slice(-6)}`,
      lastMessage: t.lastMessage,
      lastAt: t.lastAt
    }));

    res.json(threads);
  } catch (error) {
    console.error('getProductThreads error:', error);
    res.status(500).json({ message: error.message });
  }
};


/** For a seller: ALL buyer threads across ALL their products */
export const getSellerAllThreads = async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    // Find all products owned by this seller
    const products = await Product.find({ ownerId: userId }).lean();
    if (!products.length) {
      return res.json([]);
    }

    const productIds = products.map((p) => String(p._id));
    const productMap = {};
    products.forEach((p) => { productMap[String(p._id)] = p; });

    // Get latest message per room across all seller products
    const rooms = await ChatMessage.aggregate([
      { $match: { productId: { $in: productIds } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$roomId',
          productId: { $first: '$productId' },
          lastMessage: { $first: '$text' },
          lastAt: { $first: '$createdAt' }
        }
      },
      { $sort: { lastAt: -1 } }
    ]);

    // Extract buyer IDs from room IDs and resolve buyer names
    const buyerIds = [];
    const threadData = [];

    for (const r of rooms) {
      const buyerId = peerFromRoomId(r._id, userId);
      if (!buyerId || String(buyerId) === String(userId)) continue;
      buyerIds.push(buyerId);
      threadData.push({
        roomId: r._id,
        productId: r.productId,
        buyerId,
        lastMessage: r.lastMessage,
        lastAt: r.lastAt
      });
    }

    // Resolve buyer names in one query
    const buyers = await User.find({ _id: { $in: buyerIds } }).select('name').lean();
    const buyerNameMap = {};
    buyers.forEach((b) => { buyerNameMap[String(b._id)] = b.name; });

    const threads = threadData.map((t) => ({
      productId: t.productId,
      productTitle: productMap[t.productId]?.ProductName || 'Product',
      buyerId: t.buyerId,
      buyerName: buyerNameMap[t.buyerId] || `Buyer ${String(t.buyerId).slice(-6)}`,
      lastMessage: t.lastMessage,
      lastAt: t.lastAt
    }));

    res.json(threads);
  } catch (error) {
    console.error('getSellerAllThreads error:', error);
    res.status(500).json({ message: error.message });
  }
};
/** For any user: ALL threads they are involved in (Buying or Selling) */
export const getUserThreads = async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    // 1. Get all unique rooms the user is part of
    // Rooms are structured as: chat:productId:userA:userB
    // We can match parts using regex or simply look for messages where user is sender
    // But the most reliable is to find all rooms where the user has at least one message
    // or rooms involving products they own.
    
    // Better strategy: Find all unique roomIds where this userId is present in the roomId string
    // Room ID format: chat:productId:minId:maxId
    const rooms = await ChatMessage.aggregate([
      { 
        $match: { 
          roomId: { $regex: new RegExp(`:${userId}(:|$)`) } 
        } 
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$roomId',
          productId: { $first: '$productId' },
          lastMessage: { $first: '$text' },
          messageType: { $first: '$messageType' },
          lastAt: { $first: '$createdAt' }
        }
      },
      { $sort: { lastAt: -1 } }
    ]);

    if (!rooms.length) {
      return res.json([]);
    }

    // 2. Resolve common data
    const productIds = rooms.map(r => r.productId);
    const products = await Product.find({ _id: { $in: productIds } }).lean();
    const productMap = {};
    products.forEach(p => { productMap[String(p._id)] = p; });

    const peerIds = rooms.map(r => peerFromRoomId(r._id, userId)).filter(Boolean);
    const users = await User.find({ _id: { $in: peerIds } }).select('name').lean();
    const userNameMap = {};
    users.forEach(u => { userNameMap[String(u._id)] = u.name; });

    // 3. Construct thread objects
    const threads = rooms.map(r => {
      const peerId = peerFromRoomId(r._id, userId);
      const product = productMap[r.productId];
      const isSeller = product && String(product.ownerId) === String(userId);
      
      let displayMessage = r.lastMessage || '';
      if (r.messageType === 'image') displayMessage = '📸 Image';
      if (r.messageType === 'audio') displayMessage = '🎤 Voice Note';

      return {
        roomId: r._id,
        productId: r.productId,
        productTitle: product?.ProductName || 'Deleted Product',
        peerUserId: peerId,
        peerName: userNameMap[peerId] || `User …${String(peerId).slice(-4)}`,
        lastMessage: displayMessage,
        lastAt: r.lastAt,
        isSeller // Information for the frontend if needed
      };
    });

    res.json(threads);
  } catch (error) {
    console.error('getUserThreads error:', error);
    res.status(500).json({ message: error.message });
  }
};
