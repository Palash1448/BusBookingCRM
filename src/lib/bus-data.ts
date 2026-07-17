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

// ----------------- LOCAL DB IMPLEMENTATION -----------------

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

export function getStoredUsers(): UserDB[] {
  const data = localStorage.getItem("routehop_users");
  if (!data) return seedUsers();
  return JSON.parse(data);
}

export function saveStoredUsers(users: UserDB[]) {
  localStorage.setItem("routehop_users", JSON.stringify(users));
}

function seedUsers(): UserDB[] {
  const defaultUsers: UserDB[] = [
    {
      id: "admin-id",
      username: "admin",
      password: "adminpassword",
      firstName: "Super",
      lastName: "Admin",
      role: "admin",
      createdAt: new Date().toISOString()
    },
    {
      id: "agency-1",
      username: "vrl",
      password: "operatorpassword",
      firstName: "VRL",
      lastName: "Travels",
      role: "agency",
      operatorName: "VRL Travels",
      subscriptionStatus: "active",
      createdAt: new Date().toISOString()
    },
    {
      id: "agency-2",
      username: "orange",
      password: "operatorpassword",
      firstName: "Orange",
      lastName: "Tours",
      role: "agency",
      operatorName: "Orange Tours",
      subscriptionStatus: "active",
      createdAt: new Date().toISOString()
    }
  ];
  localStorage.setItem("routehop_users", JSON.stringify(defaultUsers));
  return defaultUsers;
}

export function getStoredSchedules(): Schedule[] {
  const data = localStorage.getItem("routehop_schedules");
  if (!data) return seedSchedules();
  return JSON.parse(data);
}

export function saveStoredSchedules(schedules: Schedule[]) {
  localStorage.setItem("routehop_schedules", JSON.stringify(schedules));
}

function seedSchedules(): Schedule[] {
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

  const docs: Schedule[] = [];

  dates.forEach((date) => {
    popularRoutes.forEach((route) => {
      const count = 4 + Math.floor(Math.random() * 3);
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
        const bookedCount = Math.floor(Math.random() * (totalSeats * 0.4));
        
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

        docs.push({
          _id: Math.random().toString(36).substring(2, 11),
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

  localStorage.setItem("routehop_schedules", JSON.stringify(docs));
  return docs;
}

export function getStoredBookings(): Booking[] {
  const data = localStorage.getItem("routehop_bookings");
  if (!data) return [];
  return JSON.parse(data);
}

export function saveStoredBookings(bookings: Booking[]) {
  localStorage.setItem("routehop_bookings", JSON.stringify(bookings));
}

// ----------------- EXPORTED CLIENT ENDPOINTS -----------------

export async function getSchedules(from: string, to: string, dateISO: string): Promise<Schedule[]> {
  const schedules = getStoredSchedules();
  const queryDate = dateISO.slice(0, 10);
  return schedules.filter(s => 
    s.from.toLowerCase() === from.toLowerCase() && 
    s.to.toLowerCase() === to.toLowerCase() && 
    s.date === queryDate
  );
}

export async function getScheduleById(id: string): Promise<Schedule | null> {
  const schedules = getStoredSchedules();
  return schedules.find(s => s._id === id) || null;
}

export async function saveBooking(data: any): Promise<Booking> {
  const schedules = getStoredSchedules();
  const scheduleIndex = schedules.findIndex(s => s._id === data.scheduleId);
  if (scheduleIndex === -1) throw new Error("Schedule not found");

  const schedule = schedules[scheduleIndex];
  const requestedSeats = data.passengers.map((p: any) => p.seat);
  const alreadyBooked = schedule.bookedSeats.some(seat => requestedSeats.includes(seat));
  if (alreadyBooked) {
    throw new Error("One or more requested seats are already booked");
  }

  schedule.bookedSeats.push(...requestedSeats);
  schedules[scheduleIndex] = schedule;
  saveStoredSchedules(schedules);

  const pnr = Math.random().toString(36).substring(2, 10).toUpperCase();
  const newBooking: Booking = {
    pnr,
    scheduleId: schedule._id,
    from: schedule.from,
    to: schedule.to,
    date: schedule.date,
    departure: schedule.departure,
    arrival: schedule.arrival,
    operatorName: schedule.operatorName,
    busType: schedule.busType,
    passengers: data.passengers,
    totalAmount: schedule.price * data.passengers.length,
    contactEmail: data.contactEmail,
    contactPhone: data.contactPhone,
    boardingPoint: data.boardingPoint,
    droppingPoint: data.droppingPoint,
    status: "CONFIRMED",
    username: data.username
  };

  const bookings = getStoredBookings();
  bookings.unshift(newBooking);
  saveStoredBookings(bookings);

  return newBooking;
}

export async function getBookings(username: string): Promise<Booking[]> {
  const bookings = getStoredBookings();
  return bookings.filter((b: any) => b.username === username);
}

export async function getBookingByPNR(pnr: string): Promise<Booking | null> {
  const bookings = getStoredBookings();
  return bookings.find(b => b.pnr === pnr) || null;
}

export async function cancelBooking(pnr: string): Promise<Booking> {
  const bookings = getStoredBookings();
  const bookingIndex = bookings.findIndex(b => b.pnr === pnr);
  if (bookingIndex === -1) throw new Error("Booking not found");

  const booking = bookings[bookingIndex];
  if (booking.status === "CANCELLED") {
    throw new Error("Booking is already cancelled");
  }

  booking.status = "CANCELLED";
  booking.refundAmount = booking.totalAmount * 0.8;
  bookings[bookingIndex] = booking;
  saveStoredBookings(bookings);

  const schedules = getStoredSchedules();
  const scheduleIndex = schedules.findIndex(s => s._id === booking.scheduleId);
  if (scheduleIndex !== -1) {
    const seatsToFree = booking.passengers.map(p => p.seat);
    schedules[scheduleIndex].bookedSeats = schedules[scheduleIndex].bookedSeats.filter(
      s => !seatsToFree.includes(s)
    );
    saveStoredSchedules(schedules);
  }

  return booking;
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

// ----------------- AGENCY MOCK API -----------------

export async function getAgencySchedules(agencyUserId: string): Promise<Schedule[]> {
  const schedules = getStoredSchedules();
  return schedules.filter(s => s.operatorId === agencyUserId);
}

export async function getAgencyBookings(agencyUserId: string): Promise<Booking[]> {
  const schedules = getStoredSchedules();
  const agencyScheduleIds = schedules
    .filter(s => s.operatorId === agencyUserId)
    .map(s => s._id);
  const bookings = getStoredBookings();
  return bookings.filter(b => agencyScheduleIds.includes(b.scheduleId));
}

export async function agencyCreateSchedule(data: any, agencyUserId: string): Promise<Schedule> {
  const users = getStoredUsers();
  const agency = users.find(u => u.id === agencyUserId);
  const schedules = getStoredSchedules();
  
  const newSchedule: Schedule = {
    _id: Math.random().toString(36).substring(2, 11),
    operatorId: agencyUserId,
    operatorName: agency?.operatorName || "Unknown Agency",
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

  schedules.push(newSchedule);
  saveStoredSchedules(schedules);
  return newSchedule;
}

export async function agencyUpdateSchedule(id: string, data: any, agencyUserId: string): Promise<Schedule> {
  const schedules = getStoredSchedules();
  const idx = schedules.findIndex(s => s._id === id && s.operatorId === agencyUserId);
  if (idx === -1) throw new Error("Schedule not found or unauthorized");

  const existing = schedules[idx];
  const updated = {
    ...existing,
    ...data,
    price: data.price !== undefined ? Number(data.price) : existing.price,
    totalSeats: data.busType && data.busType !== existing.busType && existing.bookedSeats.length === 0
      ? (data.busType.includes("Sleeper") ? 36 : 40)
      : existing.totalSeats
  };
  
  schedules[idx] = updated;
  saveStoredSchedules(schedules);
  return updated;
}

export async function agencyDeleteSchedule(id: string, agencyUserId: string): Promise<{ message: string }> {
  const schedules = getStoredSchedules();
  const filtered = schedules.filter(s => !(s._id === id && s.operatorId === agencyUserId));
  if (filtered.length === schedules.length) {
    throw new Error("Schedule not found or unauthorized");
  }
  saveStoredSchedules(filtered);
  return { message: "Schedule deleted successfully" };
}

// ----------------- ADMIN MOCK API -----------------

export async function getAdminStats(): Promise<{ users: number; bookings: number; schedules: number; revenue: number }> {
  const usersCount = getStoredUsers().length;
  const bookings = getStoredBookings();
  const schedulesCount = getStoredSchedules().length;
  
  const activeBookings = bookings.filter(b => b.status !== "CANCELLED");
  const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return {
    users: usersCount,
    bookings: bookings.length,
    schedules: schedulesCount,
    revenue: totalRevenue
  };
}

export async function getAdminUsers(): Promise<UserDB[]> {
  const users = getStoredUsers();
  return users.map(u => {
    const { password, ...safeUser } = u;
    return safeUser as UserDB;
  });
}

export async function getAdminBookings(): Promise<Booking[]> {
  return getStoredBookings();
}

export async function adminCreateAgency(data: any): Promise<UserDB> {
  const users = getStoredUsers();
  const existing = users.find(u => u.username.toLowerCase() === data.username.toLowerCase());
  if (existing) throw new Error("Username already exists");

  const newAgency: UserDB = {
    id: Math.random().toString(36).substring(2, 11),
    username: data.username,
    password: data.password,
    firstName: data.firstName,
    lastName: data.lastName,
    role: "agency",
    operatorName: data.operatorName,
    subscriptionStatus: "active",
    createdAt: new Date().toISOString()
  };

  users.push(newAgency);
  saveStoredUsers(users);

  const { password, ...safeUser } = newAgency;
  return safeUser as UserDB;
}

export async function adminUpdateSubscription(id: string, status: string): Promise<UserDB> {
  const users = getStoredUsers();
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) throw new Error("User not found");

  users[idx].subscriptionStatus = status;
  saveStoredUsers(users);

  const { password, ...safeUser } = users[idx];
  return safeUser as UserDB;
}

// ----------------- AUTH MOCK API -----------------

export async function clientLogin(credentials: any): Promise<UserDB> {
  const users = getStoredUsers();
  const user = users.find(u => u.username.toLowerCase() === credentials.username.toLowerCase());
  if (!user || user.password !== credentials.password) {
    throw new Error("Invalid username or password");
  }
  const { password, ...safeUser } = user;
  return safeUser as UserDB;
}

export async function clientRegister(details: any): Promise<UserDB> {
  const users = getStoredUsers();
  const existing = users.find(u => u.username.toLowerCase() === details.username.toLowerCase());
  if (existing) throw new Error("Username already exists");

  const newUser: UserDB = {
    id: Math.random().toString(36).substring(2, 11),
    username: details.username,
    password: details.password,
    firstName: details.firstName,
    lastName: details.lastName,
    role: details.role === "agency" ? "agency" : "user",
    operatorName: details.role === "agency" ? details.operatorName : undefined,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveStoredUsers(users);

  const { password, ...safeUser } = newUser;
  return safeUser as UserDB;
}

export async function clientUpdateProfile(details: any): Promise<UserDB> {
  const users = getStoredUsers();
  const idx = users.findIndex(u => u.username.toLowerCase() === details.username.toLowerCase());
  if (idx === -1) throw new Error("User not found");

  const existing = users[idx];
  users[idx] = {
    ...existing,
    firstName: details.firstName || existing.firstName,
    lastName: details.lastName || existing.lastName,
    email: details.email || existing.email,
    gender: details.gender || existing.gender,
    phone: details.phone || existing.phone,
  };
  
  saveStoredUsers(users);

  const { password, ...safeUser } = users[idx];
  return safeUser as UserDB;
}
