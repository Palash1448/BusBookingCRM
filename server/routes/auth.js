import express from "express";
import User from "../models/User.js";

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid username or password" });
    }
    res.json({ 
      id: user._id, 
      username: user.username, 
      firstName: user.firstName, 
      lastName: user.lastName,
      role: user.role,
      operatorName: user.operatorName,
      email: user.email,
      gender: user.gender,
      phone: user.phone,
      provider: user.provider
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: error.message || "Server error" });
  }
});

router.post("/register", async (req, res) => {
  try {
    const { username, password, firstName, lastName, role, operatorName } = req.body;
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ error: "Username already exists" });
    }
    
    // Default to user, but allow agency. For MVP, we trust the client.
    const userRole = role === "agency" ? "agency" : "user";
    
    const user = new User({ 
      username, password, firstName, lastName, 
      role: userRole, 
      operatorName: userRole === "agency" ? operatorName : undefined 
    });
    
    await user.save();
    res.json({ 
      id: user._id, 
      username: user.username, 
      firstName: user.firstName, 
      lastName: user.lastName,
      role: user.role,
      operatorName: user.operatorName,
      email: user.email,
      gender: user.gender,
      phone: user.phone,
      provider: user.provider
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: error.message || "Server error" });
  }
});

router.put("/profile", async (req, res) => {
  try {
    const { username, firstName, lastName, email, gender, phone } = req.body;
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    user.firstName = firstName || user.firstName;
    user.lastName = lastName || user.lastName;
    user.email = email || user.email;
    user.gender = gender || user.gender;
    user.phone = phone || user.phone;
    await user.save();
    res.json({ 
      id: user._id, 
      username: user.username, 
      firstName: user.firstName, 
      lastName: user.lastName,
      role: user.role,
      operatorName: user.operatorName,
      email: user.email,
      gender: user.gender,
      phone: user.phone,
      provider: user.provider
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: error.message || "Server error" });
  }
});

export default router;
