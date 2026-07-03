import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./server/routes/auth.js";
import scheduleRoutes from "./server/routes/schedules.js";
import bookingRoutes from "./server/routes/bookings.js";
import adminRoutes from "./server/routes/admin.js";
import agencyRoutes from "./server/routes/agency.js";
import User from "./server/models/User.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/busbooking";

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/agency", agencyRoutes);

// Use the ServerApiVersion options provided by MongoDB Atlas snippet
const clientOptions = { 
  serverApi: { 
    version: '1', 
    strict: true, 
    deprecationErrors: true 
  } 
};

async function run() {
  try {
    await mongoose.connect(MONGO_URI, clientOptions);
    // Send a ping to confirm a successful connection
    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().command({ ping: 1 });
      console.log("Pinged your deployment. You successfully connected to MongoDB!");
      
      // Auto-seed admin if none exists
      const adminExists = await User.findOne({ role: "admin" });
      if (!adminExists) {
        await User.create({
          username: "admin",
          password: "adminpassword",
          firstName: "Super",
          lastName: "Admin",
          role: "admin"
        });
        console.log("Seeded default admin user (admin / adminpassword)");
      }

      // Drop legacy email index if exists
      try {
        await mongoose.connection.db.collection("users").dropIndex("email_1");
        console.log("Dropped legacy email_1 index successfully");
      } catch (e) {
        // Index might not exist or already dropped, safe to ignore
      }
    }
    
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error("MongoDB connection error:", err);
  }
}

run().catch(console.dir);
