import mongoose from "mongoose";

const ScheduleSchema = new mongoose.Schema({
  operatorId: String,
  operatorName: String,
  busType: String,
  from: String,
  to: String,
  departure: String,
  arrival: String,
  durationMin: Number,
  price: Number,
  rating: Number,
  reviews: Number,
  amenities: [String],
  totalSeats: Number,
  bookedSeats: [String],
  boardingPoints: [String],
  droppingPoints: [String],
  date: String,
});

export default mongoose.model("Schedule", ScheduleSchema);
