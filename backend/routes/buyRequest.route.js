import express from 'express';
import {
  createBuyRequest,
  getBuyRequestsForSeller,
  getBuyRequestsForBuyer,
  getUnreadCountForSeller,
  getUnreadCountForBuyer,
  markBuyRequestRead,
  markAllBuyRequestsReadForSeller,
  setPaymentDone,
  setHandoverDone,
  rejectBuyRequest,
  deleteBuyRequest,
  deleteBuyRequestByBuyer,
} from '../controllers/buyRequest.controller.js';

const router = express.Router();

router.post('/', createBuyRequest);
router.get('/seller/:sellerId', getBuyRequestsForSeller);
router.get('/buyer/:buyerId', getBuyRequestsForBuyer);
router.get('/seller/:sellerId/unread-count', getUnreadCountForSeller);
router.get('/buyer/:buyerId/unread-count', getUnreadCountForBuyer);
router.put('/seller/:sellerId/read-all', markAllBuyRequestsReadForSeller);
router.patch('/:id/read', markBuyRequestRead);
router.patch('/:id/payment-done', setPaymentDone);
router.patch('/:id/handover', setHandoverDone);
router.patch('/:id/reject', rejectBuyRequest);
router.delete('/:id', deleteBuyRequest);
router.delete('/buyer/:buyerId/:id', deleteBuyRequestByBuyer);

export default router;
