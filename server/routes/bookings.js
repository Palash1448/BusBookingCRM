import express from "express";
import Booking from "../models/Booking.js";
import Schedule from "../models/Schedule.js";

const router = express.Router();

function generatePNR() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

router.post("/", async (req, res) => {
  try {
    const { scheduleId, passengers, contactEmail, contactPhone, boardingPoint, droppingPoint, username } = req.body;
    
    const schedule = await Schedule.findById(scheduleId);
    if (!schedule) return res.status(404).json({ error: "Schedule not found" });

    // Validate seat availability
    const requestedSeats = passengers.map(p => p.seat);
    const alreadyBooked = schedule.bookedSeats.some(seat => requestedSeats.includes(seat));
    if (alreadyBooked) {
      return res.status(400).json({ error: "One or more requested seats are already booked" });
    }

    // Add seats to schedule
    schedule.bookedSeats.push(...requestedSeats);
    await schedule.save();

    const pnr = generatePNR();
    const totalAmount = schedule.price * passengers.length;

    const booking = new Booking({
      pnr,
      scheduleId: schedule._id,
      from: schedule.from,
      to: schedule.to,
      date: schedule.date,
      departure: schedule.departure,
      arrival: schedule.arrival,
      operatorName: schedule.operatorName,
      busType: schedule.busType,
      username,
      passengers,
      totalAmount,
      contactEmail,
      contactPhone,
      boardingPoint,
      droppingPoint,
    });

    await booking.save();
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/my", async (req, res) => {
  try {
    // In MVP, we can filter by email since we might not have a strong auth middleware yet.
    // Ideally we use JWT. For now, pass email as query.
    const { username } = req.query;
    if (!username) return res.status(400).json({ error: "Username required" });

    const bookings = await Booking.find({ username }).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:pnr", async (req, res) => {
  try {
    const booking = await Booking.findOne({ pnr: req.params.pnr });
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:pnr/cancel", async (req, res) => {
  try {
    const booking = await Booking.findOne({ pnr: req.params.pnr });
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    if (booking.status === "CANCELLED") {
      return res.status(400).json({ error: "Booking is already cancelled" });
    }

    booking.status = "CANCELLED";
    booking.refundAmount = booking.totalAmount * 0.8;
    await booking.save();

    // Free up seats in Schedule
    const schedule = await Schedule.findById(booking.scheduleId);
    if (schedule) {
      const seatsToFree = booking.passengers.map(p => p.seat);
      schedule.bookedSeats = schedule.bookedSeats.filter(s => !seatsToFree.includes(s));
      await schedule.save();
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
