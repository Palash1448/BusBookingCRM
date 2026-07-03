import express from "express";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Schedule from "../models/Schedule.js";

const router = express.Router();

// Middleware to check admin role
const requireAdmin = async (req, res, next) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await User.findById(userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden: Admins only" });
    }
    req.adminUser = user;
    next();
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
};

router.use(requireAdmin);

router.get("/stats", async (req, res) => {
  try {
    const usersCount = await User.countDocuments();
    const bookingsCount = await Booking.countDocuments();
    const schedulesCount = await Schedule.countDocuments();
    const totalRevenue = await Booking.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    
    res.json({
      users: usersCount,
      bookings: bookingsCount,
      schedules: schedulesCount,
      revenue: totalRevenue[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/agencies", async (req, res) => {
  try {
    const { username, password, firstName, lastName, operatorName } = req.body;
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ error: "Username already exists" });
    }
    const agencyUser = new User({
      username,
      password,
      firstName,
      lastName,
      role: "agency",
      operatorName
    });
    await agencyUser.save();
    res.status(201).json({
      id: agencyUser._id,
      username: agencyUser.username,
      firstName: agencyUser.firstName,
      lastName: agencyUser.lastName,
      role: agencyUser.role,
      operatorName: agencyUser.operatorName
    });
  } catch (error) {
    console.error("Failed to create agency:", error);
    res.status(500).json({ error: error.message || "Server error" });
  }
});

router.put("/users/:id/subscription", async (req, res) => {
  try {
    const { subscriptionStatus } = req.body;
    const user = await User.findById(req.params.id);
    if (!user || user.role !== "agency") {
      return res.status(404).json({ error: "Agency not found" });
    }
    user.subscriptionStatus = subscriptionStatus;
    await user.save();
    res.json(user);
  } catch (error) {
    console.error("Failed to update subscription status:", error);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
