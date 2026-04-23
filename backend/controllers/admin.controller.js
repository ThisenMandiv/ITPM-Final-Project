import User from '../models/user.model.js';
import Product from '../models/product.model.js';
import bcrypt from 'bcryptjs';

// @desc    Get all users with stats
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    
    // Enrich users with product counts
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const productCount = await Product.countDocuments({ ownerId: user._id });
        const userJson = user.toJSON();
        return {
          ...userJson,
          productCount,
        };
      })
    );

    res.json({ users: usersWithStats });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create a new user by admin
// @route   POST /api/admin/users
// @access  Private/Admin
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: role || 'user',
      phone: phone || '',
    });

    await user.save();
    
    const userToReturn = user.toJSON();
    delete userToReturn.password;

    res.status(201).json({
      message: 'User created successfully',
      user: userToReturn,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update user by admin
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
export const updateUser = async (req, res) => {
  try {
    const { name, email, role, phone, isActive, bio } = req.body;
    const user = await User.findById(req.params.id);

    if (user) {
      user.name = name || user.name;
      user.email = email || user.email;
      user.role = role || user.role;
      user.phone = phone !== undefined ? phone : user.phone;
      user.isActive = isActive !== undefined ? isActive : user.isActive;
      user.bio = bio !== undefined ? bio : user.bio;

      const updatedUser = await user.save();
      const userToReturn = updatedUser.toJSON();
      delete userToReturn.password;

      res.json({
        message: 'User updated successfully',
        user: userToReturn,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete user by admin
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      // Option: Soft delete or Hard delete
      // Hard delete for now as per requested CRUD functionality
      await User.findByIdAndDelete(req.params.id);
      
      // Also delete user's products (optional but recommended for data consistency)
      await Product.deleteMany({ ownerId: req.params.id });

      res.json({ message: 'User and their products removed successfully' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
