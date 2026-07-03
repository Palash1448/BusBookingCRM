import express from "express";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Schedule from "../models/Schedule.js";

const router = express.Router();

// Middleware to check agency role
const requireAgency = async (req, res, next) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await User.findById(userId);
    if (!user || user.role !== "agency") {
      return res.status(403).json({ error: "Forbidden: Agencies only" });
    }
    req.agencyUser = user;
    next();
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
};

router.use(requireAgency);

router.get("/schedules", async (req, res) => {
  try {
    const schedules = await Schedule.find({ operatorId: req.agencyUser._id.toString() });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/schedules", async (req, res) => {
  try {
    const schedule = new Schedule({
      ...req.body,
      operatorId: req.agencyUser._id.toString(),
      operatorName: req.agencyUser.operatorName || "Unknown Agency",
      bookedSeats: [],
      rating: 5.0,
      reviews: 0
    });
    await schedule.save();
    res.status(201).json(schedule);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/bookings", async (req, res) => {
  try {
    // Find all schedules owned by this agency
    const schedules = await Schedule.find({ operatorId: req.agencyUser._id.toString() });
    const scheduleIds = schedules.map(s => s._id);
    
    // Find bookings that belong to those schedules
    const bookings = await Booking.find({ scheduleId: { $in: scheduleIds } }).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/schedules/:id", async (req, res) => {
  try {
    const schedule = await Schedule.findOne({
      _id: req.params.id,
      operatorId: req.agencyUser._id.toString()
    });
    if (!schedule) {
      return res.status(404).json({ error: "Schedule not found or unauthorized" });
    }
    
    await Schedule.deleteOne({ _id: req.params.id });
    res.json({ message: "Schedule deleted successfully" });
  } catch (error) {
    console.error("Delete schedule error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

router.put("/schedules/:id", async (req, res) => {
  try {
    const schedule = await Schedule.findOne({
      _id: req.params.id,
      operatorId: req.agencyUser._id.toString()
    });
    if (!schedule) {
      return res.status(404).json({ error: "Schedule not found or unauthorized" });
    }
    
    const { busType, from, to, departure, arrival, date, price, boardingPoints, droppingPoints } = req.body;
    
    if (busType) schedule.busType = busType;
    if (from) schedule.from = from;
    if (to) schedule.to = to;
    if (departure) schedule.departure = departure;
    if (arrival) schedule.arrival = arrival;
    if (date) schedule.date = date;
    if (price !== undefined) schedule.price = price;
    if (boardingPoints) schedule.boardingPoints = boardingPoints;
    if (droppingPoints) schedule.droppingPoints = droppingPoints;
    
    if (busType && schedule.bookedSeats.length === 0) {
      schedule.totalSeats = busType.includes("Sleeper") ? 30 : 40;
    }
    
    await schedule.save();
    res.json(schedule);
  } catch (error) {
    console.error("Update schedule error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
