import mongoose from "mongoose";
import dotenv from "dotenv";
import Schedule from "./models/Schedule.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/busbooking";

const CITIES = [
  "Bengaluru", "Mumbai", "Pune", "Hyderabad", "Chennai",
  "Delhi", "Jaipur", "Goa", "Ahmedabad", "Kochi",
];

const OPERATORS = [
  { name: "VRL Travels", rating: 4.4 },
  { name: "SRS Travels", rating: 4.2 },
  { name: "Orange Tours", rating: 4.5 },
  { name: "Kallada G4", rating: 4.3 },
  { name: "Parveen Travels", rating: 4.1 },
  { name: "Neeta Volvo", rating: 4.6 },
];

const BUS_TYPES = ["AC Sleeper", "AC Seater", "Non-AC Sleeper", "Volvo Multi-Axle"];
const AMENITIES = ["WiFi", "Charging Point", "Blanket", "Water Bottle", "Reading Light", "CCTV"];

function pad(n) { return n.toString().padStart(2, "0"); }

function minutesToTime(m) {
  const h = Math.floor(m / 60) % 24;
  return `${pad(h)}:${pad(m % 60)}`;
}

function generateSeatIds(total, sleeper) {
  if (sleeper) {
    const perDeck = total / 2;
    return [
      ...Array.from({ length: perDeck }, (_, i) => `L${i + 1}`),
      ...Array.from({ length: perDeck }, (_, i) => `U${i + 1}`),
    ];
  }
  return Array.from({ length: total }, (_, i) => `S${i + 1}`);
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to DB");

  await Schedule.deleteMany({});
  console.log("Cleared old schedules");

  const dates = [
    new Date().toISOString().slice(0, 10),
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
  ];

  const popularRoutes = [
    { from: "Bengaluru", to: "Mumbai" },
    { from: "Delhi", to: "Jaipur" },
    { from: "Pune", to: "Goa" },
    { from: "Hyderabad", to: "Chennai" },
    { from: "Mumbai", to: "Ahmedabad" },
    { from: "Chennai", to: "Kochi" },
  ];

  const docs = [];

  for (const date of dates) {
    for (const route of popularRoutes) {
      const count = 6 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        const op = OPERATORS[Math.floor(Math.random() * OPERATORS.length)];
        const busType = BUS_TYPES[Math.floor(Math.random() * BUS_TYPES.length)];
        const depMin = 6 * 60 + Math.floor(Math.random() * 18 * 60);
        const duration = 360 + Math.floor(Math.random() * 540); 
        const arrMin = depMin + duration;
        const isSleeper = busType.includes("Sleeper");
        const totalSeats = isSleeper ? 36 : 40;
        const price = 599 + Math.floor(Math.random() * 1400);
        const amenityCount = 3 + Math.floor(Math.random() * 3);
        const amenities = [...AMENITIES].sort(() => Math.random() - 0.5).slice(0, amenityCount);
        const bookedCount = Math.floor(Math.random() * (totalSeats * 0.5));
        const allSeatIds = generateSeatIds(totalSeats, isSleeper);
        const bookedSeats = [...allSeatIds].sort(() => Math.random() - 0.5).slice(0, bookedCount);

        docs.push({
          operatorId: op.name.toLowerCase().replace(/\s+/g, "-"),
          operatorName: op.name,
          busType,
          from: route.from,
          to: route.to,
          departure: minutesToTime(depMin),
          arrival: minutesToTime(arrMin),
          durationMin: duration,
          price,
          rating: Math.round((op.rating + (Math.random() - 0.5) * 0.4) * 10) / 10,
          reviews: 200 + Math.floor(Math.random() * 4000),
          amenities,
          totalSeats,
          bookedSeats,
          boardingPoints: ["Central Bus Stand", "Airport Junction", "City Mall"],
          droppingPoints: ["Main Terminal", "Highway Plaza", "Old City"],
          date,
        });
      }
    }
  }

  await Schedule.insertMany(docs);
  console.log(`Inserted ${docs.length} schedules`);
  
  mongoose.disconnect();
}

seed().catch(console.error);
