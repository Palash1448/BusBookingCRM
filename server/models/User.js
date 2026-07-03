import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { type: String, enum: ['user', 'agency', 'admin'], default: 'user' },
  operatorName: { type: String },
  subscriptionStatus: { type: String, enum: ['Active', 'Expired', 'Trial'], default: 'Trial' },
  email: { type: String },
  gender: { type: String },
  phone: { type: String },
  provider: { type: String },
}, { timestamps: true });

export default mongoose.model("User", UserSchema);
