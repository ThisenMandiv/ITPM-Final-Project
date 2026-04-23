import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword, role: 'user' });
    await newUser.save();
    
    // Virtual fields like profileStrength need to be toJSON() or accessed via the document
    const userToReturn = newUser.toJSON();

    res.status(201).json({ 
      message: "User registered successfully",
      user: {
        id: userToReturn._id,
        name: userToReturn.name,
        email: userToReturn.email,
        role: userToReturn.role,
        profileStrength: userToReturn.profileStrength
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("Login attempt:", { email, passwordLength: password?.length });

    const user = await User.findOne({ email });
    if (!user) {
      console.log("User not found:", email);
      return res.status(404).json({ message: "User not found" });
    }
    console.log("User found:", { email: user.email, role: user.role, hasPassword: !!user.password });

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("Password match:", isMatch);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });
    
    if (!user.isActive) return res.status(403).json({ message: "Account deactivated" });
    
    console.log("Signing token with secret:", process.env.JWT_SECRET.substring(0, 5) + "...");
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
    console.log("Token generated for user:", user.email);
    const userToReturn = user.toJSON();

    res.cookie("token", token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.status(200).json({ 
      message: "Login successful", 
      token,
      user: {
        id: userToReturn._id,
        name: userToReturn.name,
        email: userToReturn.email,
        phone: userToReturn.phone,
        bio: userToReturn.bio,
        profilePicture: userToReturn.profilePicture,
        role: userToReturn.role,
        profileStrength: userToReturn.profileStrength
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("token");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};