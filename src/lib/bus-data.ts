import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  limit, 
  runTransaction,
  writeBatch
} from "firebase/firestore";
import { db, firebaseConfig } from "./firebase";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut } from "firebase/auth";

export type BusType = "AC Sleeper" | "AC Seater" | "Non-AC Sleeper" | "Volvo Multi-Axle";
export type Amenity = "WiFi" | "Charging Point" | "Blanket" | "Water Bottle" | "Reading Light" | "CCTV";

export const CITIES = [
  "Bengaluru", "Mumbai", "Pune", "Hyderabad", "Chennai",
  "Delhi", "Jaipur", "Goa", "Ahmedabad", "Kochi",
];

export interface Schedule {
  _id: string;
  operatorId: string;
  operatorName: string;
  busType: BusType;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  durationMin: number;
  price: number;
  rating: number;
  reviews: number;
  amenities: Amenity[];
  totalSeats: number;
  bookedSeats: string[];
  boardingPoints: string[];
  droppingPoints: string[];
  date: string;
}

export interface Passenger {
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  seat: string;
}

export interface Booking {
  pnr: string;
  scheduleId: string;
  from: string;
  to: string;
  date: string;
  departure: string;
  arrival: string;
  operatorName: string;
  busType: string;
  passengers: Passenger[];
  totalAmount: number;
  contactEmail: string;
  contactPhone: string;
  boardingPoint: string;
  droppingPoint?: string;
  status?: string;
  refundAmount?: number;
  username?: string;
  createdAt?: string;
}

export interface UserDB {
  id: string;
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  role: "user" | "agency" | "admin";
  operatorName?: string;
  email?: string;
  gender?: string;
  phone?: string;
  provider?: string;
  subscriptionStatus?: string;
  createdAt?: string;
}

function pad(n: number) { return n.toString().padStart(2, "0"); }
export function formatDuration(min: number) {
  return `${Math.floor(min / 60)}h ${pad(min % 60)}m`;
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(amount);
}

const toEmail = (username: string) => {
  return username.includes("@") ? username.trim() : `${username.trim().toLowerCase()}@routehop.com`;
};

// ----------------- FIRESTORE DATA MIGRATION & SEEDING -----------------

const OPERATORS = [
  { name: "VRL Travels", rating: 4.4 },
  { name: "SRS Travels", rating: 4.2 },
  { name: "Orange Tours", rating: 4.5 },
  { name: "Kallada G4", rating: 4.3 },
  { name: "Parveen Travels", rating: 4.1 },
  { name: "Neeta Volvo", rating: 4.6 },
];

const BUS_TYPES: BusType[] = ["AC Sleeper", "AC Seater", "Non-AC Sleeper", "Volvo Multi-Axle"];
const AMENITIES: Amenity[] = ["WiFi", "Charging Point", "Blanket", "Water Bottle", "Reading Light", "CCTV"];

function minutesToTime(m: number) {
  const h = Math.floor(m / 60) % 24;
  return `${pad(h)}:${pad(m % 60)}`;
}

async function ensureSchedulesSeeded() {
  try {
    const schedulesCol = collection(db, "schedules");
    const q = query(schedulesCol, limit(1));
    const snap = await getDocs(q);
    if (snap.empty) {
      console.log("Firestore schedules collection is empty. Seeding schedules...");
      await performSeeding();
      console.log("Seeding schedules complete.");
    }
  } catch (error) {
    console.error("Failed to seed schedules in Firestore", error);
  }
}

async function performSeeding() {
  const dates = [
    new Date().toISOString().slice(0, 10),
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
    new Date(Date.now() + 86400000 * 6).toISOString().slice(0, 10),
  ];

  const popularRoutes = [
    { from: "Bengaluru", to: "Mumbai" },
    { from: "Delhi", to: "Jaipur" },
    { from: "Pune", to: "Goa" },
    { from: "Hyderabad", to: "Chennai" },
    { from: "Mumbai", to: "Ahmedabad" },
    { from: "Chennai", to: "Kochi" },
  ];

  const batch = writeBatch(db);
  const schedulesCol = collection(db, "schedules");

  dates.forEach((date) => {
    popularRoutes.forEach((route) => {
      // Keep number of seeded documents reasonable to fit in batch limits (Max 500)
      const count = 3 + Math.floor(Math.random() * 2); // 3-4 schedules per day per route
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
        const bookedCount = Math.floor(Math.random() * (totalSeats * 0.3));
        
        const seats: string[] = [];
        if (isSleeper) {
          const half = Math.ceil(totalSeats / 2);
          for (let s = 1; s <= half; s++) seats.push(`L${s}`);
          for (let s = 1; s <= half; s++) seats.push(`U${s}`);
        } else {
          for (let s = 1; s <= totalSeats; s++) seats.push(String(s));
        }
        const bookedSeats = [...seats].sort(() => Math.random() - 0.5).slice(0, bookedCount);

        let operatorId = op.name.toLowerCase().replace(/\s+/g, "-");
        if (op.name === "VRL Travels") operatorId = "agency-1";
        if (op.name === "Orange Tours") operatorId = "agency-2";

        const docRef = doc(schedulesCol);
        batch.set(docRef, {
          operatorId,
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
    });
  });

  await batch.commit();
}

// ----------------- FIRESTORE DATA LAYERS -----------------

export async function getSchedules(from: string, to: string, dateISO: string): Promise<Schedule[]> {
  await ensureSchedulesSeeded();

  const queryDate = dateISO.slice(0, 10);
  const q = query(
    collection(db, "schedules"),
    where("from", "==", from),
    where("to", "==", to),
    where("date", "==", queryDate)
  );
  
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ _id: d.id, ...d.data() } as Schedule));
}

export async function getScheduleById(id: string): Promise<Schedule | null> {
  const docRef = doc(db, "schedules", id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { _id: snap.id, ...snap.data() } as Schedule;
}

export async function saveBooking(data: any): Promise<Booking> {
  const pnr = Math.random().toString(36).substring(2, 10).toUpperCase();
  let newBooking: Booking | null = null;

  await runTransaction(db, async (transaction) => {
    const scheduleRef = doc(db, "schedules", data.scheduleId);
    const scheduleDoc = await transaction.get(scheduleRef);
    if (!scheduleDoc.exists()) {
      throw new Error("Schedule not found");
    }

    const scheduleData = scheduleDoc.data();
    const bookedSeats = scheduleData.bookedSeats || [];
    const requestedSeats = data.passengers.map((p: any) => p.seat);
    const alreadyBooked = bookedSeats.some((seat: string) => requestedSeats.includes(seat));
    if (alreadyBooked) {
      throw new Error("One or more requested seats are already booked");
    }

    const updatedBookedSeats = [...bookedSeats, ...requestedSeats];
    transaction.update(scheduleRef, { bookedSeats: updatedBookedSeats });

    const totalAmount = scheduleData.price * data.passengers.length;

    const bookingDocRef = doc(collection(db, "bookings"));
    newBooking = {
      pnr,
      scheduleId: data.scheduleId,
      from: scheduleData.from,
      to: scheduleData.to,
      date: scheduleData.date,
      departure: scheduleData.departure,
      arrival: scheduleData.arrival,
      operatorName: scheduleData.operatorName,
      busType: scheduleData.busType,
      passengers: data.passengers,
      totalAmount,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      boardingPoint: data.boardingPoint,
      droppingPoint: data.droppingPoint,
      status: "CONFIRMED",
      username: data.username,
      createdAt: new Date().toISOString()
    };

    transaction.set(bookingDocRef, newBooking);
  });

  if (!newBooking) throw new Error("Failed to save booking");
  return newBooking;
}

export async function getBookings(username: string): Promise<Booking[]> {
  const q = query(
    collection(db, "bookings"),
    where("username", "==", username)
  );
  const snap = await getDocs(q);
  const docs = snap.docs.map(d => d.data() as Booking);
  return docs.sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeB - timeA;
  });
}

export async function getBookingByPNR(pnr: string): Promise<Booking | null> {
  const q = query(collection(db, "bookings"), where("pnr", "==", pnr), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as Booking;
}

export async function cancelBooking(pnr: string): Promise<Booking> {
  let updatedBooking: Booking | null = null;

  await runTransaction(db, async (transaction) => {
    const q = query(collection(db, "bookings"), where("pnr", "==", pnr), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) throw new Error("Booking not found");

    const bookingDoc = snap.docs[0];
    const bookingData = bookingDoc.data() as Booking;
    if (bookingData.status === "CANCELLED") {
      throw new Error("Booking is already cancelled");
    }

    const bookingRef = doc(db, "bookings", bookingDoc.id);
    const refundAmount = bookingData.totalAmount * 0.8;

    transaction.update(bookingRef, {
      status: "CANCELLED",
      refundAmount: refundAmount
    });

    updatedBooking = {
      ...bookingData,
      status: "CANCELLED",
      refundAmount
    };

    const scheduleRef = doc(db, "schedules", bookingData.scheduleId);
    const scheduleDoc = await transaction.get(scheduleRef);
    if (scheduleDoc.exists()) {
      const scheduleData = scheduleDoc.data();
      const seatsToFree = bookingData.passengers.map(p => p.seat);
      const updatedBookedSeats = (scheduleData.bookedSeats || []).filter(
        (s: string) => !seatsToFree.includes(s)
      );
      transaction.update(scheduleRef, { bookedSeats: updatedBookedSeats });
    }
  });

  if (!updatedBooking) throw new Error("Failed to cancel booking");
  return updatedBooking;
}

export function generateSeatIds(totalSeats: number, sleeper: boolean): string[] {
  const seats: string[] = [];
  if (sleeper) {
    const half = Math.ceil(totalSeats / 2);
    for (let i = 1; i <= half; i++) {
      seats.push(`L${i}`);
    }
    for (let i = 1; i <= half; i++) {
      seats.push(`U${i}`);
    }
  } else {
    for (let i = 1; i <= totalSeats; i++) {
      seats.push(String(i));
    }
  }
  return seats;
}

// ----------------- FIRESTORE AGENCY ACTIONS -----------------

export async function getAgencySchedules(agencyUserId: string): Promise<Schedule[]> {
  const q = query(
    collection(db, "schedules"),
    where("operatorId", "==", agencyUserId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ _id: d.id, ...d.data() } as Schedule));
}

export async function getAgencyBookings(agencyUserId: string): Promise<Booking[]> {
  const schedules = await getAgencySchedules(agencyUserId);
  const scheduleIds = schedules.map(s => s._id);
  if (scheduleIds.length === 0) return [];

  const chunks: string[][] = [];
  for (let i = 0; i < scheduleIds.length; i += 30) {
    chunks.push(scheduleIds.slice(i, i + 30));
  }

  const allBookings: Booking[] = [];
  for (const chunk of chunks) {
    const q = query(
      collection(db, "bookings"),
      where("scheduleId", "in", chunk)
    );
    const snap = await getDocs(q);
    allBookings.push(...snap.docs.map(d => d.data() as Booking));
  }

  return allBookings.sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeB - timeA;
  });
}

export async function agencyCreateSchedule(data: any, agencyUserId: string): Promise<Schedule> {
  const userRef = doc(db, "users", agencyUserId);
  const userDoc = await getDoc(userRef);
  const operatorName = userDoc.exists() ? userDoc.data().operatorName : "Unknown Operator";

  const scheduleData = {
    operatorId: agencyUserId,
    operatorName: operatorName || "Unknown Operator",
    busType: data.busType,
    from: data.from,
    to: data.to,
    departure: data.departure,
    arrival: data.arrival,
    durationMin: data.durationMin || 480,
    price: Number(data.price),
    rating: 5.0,
    reviews: 0,
    amenities: data.amenities || [],
    totalSeats: data.busType.includes("Sleeper") ? 36 : 40,
    bookedSeats: [],
    boardingPoints: data.boardingPoints || ["Central Bus Stand"],
    droppingPoints: data.droppingPoints || ["Main Terminal"],
    date: data.date,
  };

  const docRef = doc(collection(db, "schedules"));
  await setDoc(docRef, scheduleData);
  return { _id: docRef.id, ...scheduleData } as Schedule;
}

export async function agencyUpdateSchedule(id: string, data: any, agencyUserId: string): Promise<Schedule> {
  const docRef = doc(db, "schedules", id);
  const snap = await getDoc(docRef);
  if (!snap.exists() || snap.data().operatorId !== agencyUserId) {
    throw new Error("Schedule not found or unauthorized");
  }

  const existing = snap.data();
  const updateData = {
    ...data,
    price: data.price !== undefined ? Number(data.price) : existing.price,
    totalSeats: data.busType && data.busType !== existing.busType && (existing.bookedSeats || []).length === 0
      ? (data.busType.includes("Sleeper") ? 36 : 40)
      : existing.totalSeats || 40
  };

  await updateDoc(docRef, updateData);
  return { _id: id, ...existing, ...updateData } as Schedule;
}

export async function agencyDeleteSchedule(id: string, agencyUserId: string): Promise<{ message: string }> {
  const docRef = doc(db, "schedules", id);
  const snap = await getDoc(docRef);
  if (!snap.exists() || snap.data().operatorId !== agencyUserId) {
    throw new Error("Schedule not found or unauthorized");
  }
  await deleteDoc(docRef);
  return { message: "Schedule deleted successfully" };
}

// ----------------- FIRESTORE SUPERADMIN ACTIONS -----------------

export async function getAdminStats(): Promise<{ users: number; bookings: number; schedules: number; revenue: number }> {
  const usersSnap = await getDocs(collection(db, "users"));
  const bookingsSnap = await getDocs(collection(db, "bookings"));
  const schedulesSnap = await getDocs(collection(db, "schedules"));

  const bookings = bookingsSnap.docs.map(d => d.data() as Booking);
  const activeBookings = bookings.filter(b => b.status !== "CANCELLED");
  const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return {
    users: usersSnap.size,
    bookings: bookingsSnap.size,
    schedules: schedulesSnap.size,
    revenue: totalRevenue
  };
}

export async function getAdminUsers(): Promise<UserDB[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as UserDB));
}

export async function getAdminBookings(): Promise<Booking[]> {
  const snap = await getDocs(collection(db, "bookings"));
  return snap.docs.map(d => d.data() as Booking);
}

export async function adminCreateAgency(data: any): Promise<UserDB> {
  const email = toEmail(data.username);
  const password = data.password;

  // Secondary instance setup for registrations
  const secondaryApp = initializeApp(firebaseConfig, "secondary-reg");
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const firebaseUser = userCredential.user;

    const userProfile = {
      username: data.username,
      firstName: data.firstName,
      lastName: data.lastName,
      role: "agency" as const,
      operatorName: data.operatorName,
      email: firebaseUser.email || "",
      subscriptionStatus: "active",
      createdAt: new Date().toISOString()
    };

    await setDoc(doc(db, "users", firebaseUser.uid), userProfile);

    await signOut(secondaryAuth);
    await deleteApp(secondaryApp);

    return { id: firebaseUser.uid, ...userProfile };
  } catch (err) {
    await deleteApp(secondaryApp).catch(() => {});
    throw err;
  }
}

export async function adminUpdateSubscription(id: string, status: string): Promise<UserDB> {
  const userRef = doc(db, "users", id);
  await updateDoc(userRef, { subscriptionStatus: status });

  const snap = await getDoc(userRef);
  return { id: snap.id, ...snap.data() } as UserDB;
}
