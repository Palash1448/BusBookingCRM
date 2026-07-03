import mongoose from "mongoose";

const PassengerSchema = new mongoose.Schema({
  name: String,
  age: Number,
  gender: String,
  seat: String,
});

const BookingSchema = new mongoose.Schema({
  pnr: { type: String, required: true, unique: true },
  scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: "Schedule", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  username: String,
  from: String,
  to: String,
  date: String,
  departure: String,
  arrival: String,
  operatorName: String,
  busType: String,
  passengers: [PassengerSchema],
  totalAmount: Number,
  contactEmail: String,
  contactPhone: String,
  boardingPoint: String,
  droppingPoint: String,
  status: { type: String, default: "CONFIRMED" },
  refundAmount: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model("Booking", BookingSchema);
