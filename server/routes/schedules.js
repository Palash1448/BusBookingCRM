import express from "express";
import Schedule from "../models/Schedule.js";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const { from, to, date } = req.query;
    if (!from || !to || !date) {
      return res.status(400).json({ error: "Missing required query parameters" });
    }
    
    // In a real app we'd query by date too, but we might seed generic ones or generate dynamically.
    // For this MVP, let's query MongoDB for matching routes.
    const schedules = await Schedule.find({ from, to, date });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const schedule = await Schedule.findById(req.params.id);
    if (!schedule) return res.status(404).json({ error: "Schedule not found" });
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
