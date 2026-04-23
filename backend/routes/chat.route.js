import express from 'express';
import { getChatHistory, getProductThreads, getSellerAllThreads, getUserThreads } from '../controllers/chat.controller.js';
import { upload, handleFileUpload } from '../controllers/chatUpload.controller.js';

const router = express.Router();

router.get('/history', getChatHistory);
router.get('/product-threads', getProductThreads);
router.get('/seller-threads', getSellerAllThreads);
router.get('/user-threads', getUserThreads);

// Multimedia upload
router.post('/upload', upload.single('file'), handleFileUpload);

export default router;
