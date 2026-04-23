import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { protect } from '../middleware/authMiddleware.js';
import {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  deactivateAccount,
  changePassword,
  getProfileStrength,
  getSavedFilters,
  saveFilter,
  updateFilter,
  deleteFilter,
} from '../controllers/user.controller.js';

const router = express.Router();

// ─── Multer Setup for Profile Picture ───────────────────────────────────────
const __dirname = path.resolve();
const uploadDir = path.join(__dirname, 'uploads/profiles');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `profile-${req.user._id}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only image files allowed'));
  },
});

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.delete('/profile', protect, deactivateAccount);

router.post('/profile/picture', protect, upload.single('profilePicture'), uploadProfilePicture);

router.put('/change-password', protect, changePassword);
router.get('/profile/strength', protect, getProfileStrength);

router.get('/saved-filters', protect, getSavedFilters);
router.post('/saved-filters', protect, saveFilter);
router.put('/saved-filters/:filterId', protect, updateFilter);
router.delete('/saved-filters/:filterId', protect, deleteFilter);

export default router;
