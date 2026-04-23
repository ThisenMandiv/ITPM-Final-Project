import path from 'path';
import fs from 'fs';
import User from '../models/user.model.js';
import bcrypt from 'bcryptjs';

// ─── Get current user profile ─────────────────────
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ user: user.toJSON() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Update profile ────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, bio, role } = req.body;

    const user = await User.findById(req.user._id);
    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;
    if (role) user.role = role;

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: user.toJSON(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Upload profile picture ───────────────
export const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const user = await User.findById(req.user._id);
    user.profilePicture = `/uploads/profiles/${req.file.filename}`;
    await user.save();

    res.json({
      message: 'Profile picture updated',
      profilePicture: user.profilePicture,
      profileStrength: user.profileStrength,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Deactivate account ────────────────────────
export const deactivateAccount = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isActive: false });
    res.json({ message: 'Account deactivated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Change Password ─────────────────────────────────────────
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Profile Strength Meter ───────────────
export const getProfileStrength = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ profileStrength: user.profileStrength });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Saved Search Filters ────────────────────────────────────────────────────

export const getSavedFilters = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('savedSearchFilters');
    res.json({ filters: user.savedSearchFilters });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const saveFilter = async (req, res) => {
  try {
    const { name, category, condition, minPrice, maxPrice, keyword, sort } = req.body;
    if (!name) return res.status(400).json({ message: 'Filter name is required' });

    const user = await User.findById(req.user._id);
    user.savedSearchFilters.push({
      name,
      category: category || '',
      condition: condition || '',
      minPrice,
      maxPrice,
      keyword: keyword || '',
      sort: sort || 'newest',
    });
    await user.save();

    res.status(201).json({
      message: 'Search filter saved',
      filters: user.savedSearchFilters,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateFilter = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const filter = user.savedSearchFilters.id(req.params.filterId);
    if (!filter) return res.status(404).json({ message: 'Filter not found' });

    const { name, category, condition, minPrice, maxPrice, keyword, sort } = req.body;
    if (name) filter.name = name;
    if (category !== undefined) filter.category = category;
    if (condition !== undefined) filter.condition = condition;
    if (minPrice !== undefined) filter.minPrice = minPrice;
    if (maxPrice !== undefined) filter.maxPrice = maxPrice;
    if (keyword !== undefined) filter.keyword = keyword;
    if (sort !== undefined) filter.sort = sort;

    await user.save();
    res.json({ message: 'Filter updated', filters: user.savedSearchFilters });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteFilter = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.savedSearchFilters = user.savedSearchFilters.filter(
      (f) => f._id.toString() !== req.params.filterId
    );
    await user.save();
    res.json({ message: 'Filter deleted', filters: user.savedSearchFilters });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
