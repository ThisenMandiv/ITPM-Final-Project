import BuyRequest from '../models/BuyRequest.model.js';
import Product from '../models/Product.model.js';
import mongoose from 'mongoose';

export const createBuyRequest = async (req, res) => {
  try {
    const {
      productId,
      buyerUserId,
      buyerName,
      studentId,
      department,
      dayType,
      contactNumber,
      requestedQuantity,
      reason,
      preferredPickupTime,
      preferredPickupLocation,
      paymentMethod,
    } = req.body;

    if (!productId || !buyerName || !studentId || !department || !contactNumber || !reason) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const sellerId = product.ownerId;
    const buyerOid = buyerUserId && mongoose.Types.ObjectId.isValid(buyerUserId)
      ? new mongoose.Types.ObjectId(buyerUserId)
      : null;

    if (buyerOid && sellerId.equals(buyerOid)) {
      return res.status(400).json({ message: 'You cannot request to buy your own product' });
    }

    const qty = Number(requestedQuantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({ message: 'Invalid quantity' });
    }
    if (product.Quantity != null && qty > product.Quantity) {
      return res.status(400).json({ message: 'Requested quantity exceeds available stock' });
    }

    const doc = await BuyRequest.create({
      productId,
      sellerId,
      buyerUserId: buyerOid,
      buyerName: String(buyerName).trim(),
      studentId: String(studentId).trim(),
      department: String(department).trim(),
      dayType: dayType === 'Weekend' ? 'Weekend' : 'Weekday',
      contactNumber: String(contactNumber).trim(),
      requestedQuantity: qty,
      reason: String(reason).trim(),
      preferredPickupTime: preferredPickupTime || '',
      preferredPickupLocation: preferredPickupLocation || '',
      paymentMethod: paymentMethod || 'Cash',
      readBySeller: false,
    });

    const populated = await BuyRequest.findById(doc._id)
      .populate('productId', 'ProductName ProductType Price image')
      .populate('buyerUserId', 'name email')
      .lean();

    res.status(201).json(populated);
  } catch (error) {
    console.error('createBuyRequest error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getBuyRequestsForSeller = async (req, res) => {
  try {
    const { sellerId } = req.params;
    const decoded = decodeURIComponent(sellerId);

    if (!decoded || !mongoose.Types.ObjectId.isValid(decoded)) {
      return res.status(400).json({ message: 'Invalid seller ID' });
    }

    const sellerOid = new mongoose.Types.ObjectId(decoded);

    const list = await BuyRequest.find({ sellerId: sellerOid })
      .sort({ createdAt: -1 })
      .populate('productId', 'ProductName ProductType Price image Quantity')
      .populate('buyerUserId', 'name email')
      .lean();

    res.json(list);
  } catch (error) {
    console.error('getBuyRequestsForSeller error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getBuyRequestsForBuyer = async (req, res) => {
  try {
    const { buyerId } = req.params;
    const decoded = decodeURIComponent(buyerId);

    if (!decoded || !mongoose.Types.ObjectId.isValid(decoded)) {
      return res.status(400).json({ message: 'Invalid buyer ID' });
    }

    const buyerOid = new mongoose.Types.ObjectId(decoded);

    const list = await BuyRequest.find({ buyerUserId: buyerOid })
      .sort({ createdAt: -1 })
      .populate('productId', 'ProductName ProductType Price image Quantity')
      .populate('sellerId', 'name email')
      .lean();

    res.json(list);
  } catch (error) {
    console.error('getBuyRequestsForBuyer error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getUnreadCountForSeller = async (req, res) => {
  try {
    const { sellerId } = req.params;
    const decoded = decodeURIComponent(sellerId);

    if (!decoded || !mongoose.Types.ObjectId.isValid(decoded)) {
      return res.status(400).json({ message: 'Invalid seller ID' });
    }

    const sellerOid = new mongoose.Types.ObjectId(decoded);
    const count = await BuyRequest.countDocuments({ sellerId: sellerOid, readBySeller: false });

    res.json({ count });
  } catch (error) {
    console.error('getUnreadCountForSeller error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getUnreadCountForBuyer = async (req, res) => {
  try {
    const { buyerId } = req.params;
    const decoded = decodeURIComponent(buyerId);

    if (!decoded || !mongoose.Types.ObjectId.isValid(decoded)) {
      return res.status(400).json({ message: 'Invalid buyer ID' });
    }

    const buyerOid = new mongoose.Types.ObjectId(decoded);
    const count = await BuyRequest.countDocuments({
      buyerUserId: buyerOid,
      handoverDone: false,
      rejected: false
    });

    res.json({ count });
  } catch (error) {
    console.error('getUnreadCountForBuyer error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const markBuyRequestRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId } = req.body;

    if (!sellerId || !mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ message: 'sellerId required' });
    }

    const reqDoc = await BuyRequest.findById(id);
    if (!reqDoc) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (!reqDoc.sellerId.equals(new mongoose.Types.ObjectId(sellerId))) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    reqDoc.readBySeller = true;
    await reqDoc.save();

    const populated = await BuyRequest.findById(reqDoc._id)
      .populate('productId', 'ProductName ProductType Price image Quantity')
      .populate('buyerUserId', 'name email')
      .lean();

    res.json(populated);
  } catch (error) {
    console.error('markBuyRequestRead error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const markAllBuyRequestsReadForSeller = async (req, res) => {
  try {
    const { sellerId } = req.params;
    const decoded = decodeURIComponent(sellerId);

    if (!decoded || !mongoose.Types.ObjectId.isValid(decoded)) {
      return res.status(400).json({ message: 'Invalid seller ID' });
    }

    const sellerOid = new mongoose.Types.ObjectId(decoded);

    await BuyRequest.updateMany({ sellerId: sellerOid, readBySeller: false }, { readBySeller: true });

    res.json({ success: true });
  } catch (error) {
    console.error('markAllBuyRequestsReadForSeller error:', error);
    res.status(500).json({ message: error.message });
  }
};

async function assertSellerOwnsRequest(id, sellerId) {
  if (!sellerId || !mongoose.Types.ObjectId.isValid(sellerId)) {
    return { error: { status: 400, message: 'sellerId required' } };
  }
  const reqDoc = await BuyRequest.findById(id);
  if (!reqDoc) {
    return { error: { status: 404, message: 'Request not found' } };
  }
  if (!reqDoc.sellerId.equals(new mongoose.Types.ObjectId(sellerId))) {
    return { error: { status: 403, message: 'Forbidden' } };
  }
  return { reqDoc };
}

async function respondPopulated(id) {
  return BuyRequest.findById(id)
    .populate('productId', 'ProductName ProductType Price image Quantity')
    .populate('buyerUserId', 'name email')
    .lean();
}

export const setPaymentDone = async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId } = req.body;
    const check = await assertSellerOwnsRequest(id, sellerId);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });
    if (check.reqDoc.rejected) {
      return res.status(400).json({ message: 'Request was rejected' });
    }
    check.reqDoc.paymentDone = true;
    await check.reqDoc.save();
    res.json(await respondPopulated(id));
  } catch (error) {
    console.error('setPaymentDone error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const setHandoverDone = async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId } = req.body;
    const check = await assertSellerOwnsRequest(id, sellerId);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });
    if (check.reqDoc.rejected) {
      return res.status(400).json({ message: 'Request was rejected' });
    }
    check.reqDoc.handoverDone = true;
    await check.reqDoc.save();
    res.json(await respondPopulated(id));
  } catch (error) {
    console.error('setHandoverDone error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const rejectBuyRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId } = req.body;
    const check = await assertSellerOwnsRequest(id, sellerId);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });
    check.reqDoc.rejected = true;
    await check.reqDoc.save();
    res.json(await respondPopulated(id));
  } catch (error) {
    console.error('rejectBuyRequest error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteBuyRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const sellerId = req.body?.sellerId || req.query?.sellerId;
    const check = await assertSellerOwnsRequest(id, sellerId);
    if (check.error) return res.status(check.error.status).json({ message: check.error.message });
    await BuyRequest.findByIdAndDelete(id);
    res.json({ success: true, _id: id });
  } catch (error) {
    console.error('deleteBuyRequest error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteBuyRequestByBuyer = async (req, res) => {
  try {
    const { buyerId, id } = req.params;
    const decodedBuyer = decodeURIComponent(buyerId);

    if (!decodedBuyer || !mongoose.Types.ObjectId.isValid(decodedBuyer)) {
      return res.status(400).json({ message: 'Invalid buyer ID' });
    }

    const buyerOid = new mongoose.Types.ObjectId(decodedBuyer);
    const reqDoc = await BuyRequest.findById(id);

    if (!reqDoc) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (!reqDoc.buyerUserId || !reqDoc.buyerUserId.equals(buyerOid)) {
      return res.status(403).json({ message: 'You can only delete your own requests' });
    }

    await BuyRequest.findByIdAndDelete(id);
    res.json({ success: true, _id: id });
  } catch (error) {
    console.error('deleteBuyRequestByBuyer error:', error);
    res.status(500).json({ message: error.message });
  }
};
