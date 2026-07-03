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

const API_BASE = "/api";

export async function getSchedules(from: string, to: string, dateISO: string): Promise<Schedule[]> {
  const params = new URLSearchParams({ from, to, date: dateISO });
  const res = await fetch(`${API_BASE}/schedules/search?${params}`);
  if (!res.ok) return [];
  return res.json();
}

export async function getScheduleById(id: string): Promise<Schedule | null> {
  const res = await fetch(`${API_BASE}/schedules/${id}`);
  if (!res.ok) return null;
  return res.json();
}

export async function saveBooking(data: any): Promise<Booking> {
  const res = await fetch(`${API_BASE}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to create booking");
  return res.json();
}

export async function getBookings(username: string): Promise<Booking[]> {
  const res = await fetch(`${API_BASE}/bookings/my?username=${encodeURIComponent(username)}`);
  if (!res.ok) return [];
  return res.json();
}

export async function getBookingByPNR(pnr: string): Promise<Booking | null> {
  const res = await fetch(`${API_BASE}/bookings/${pnr}`);
  if (!res.ok) return null;
  return res.json();
}

export async function cancelBooking(pnr: string): Promise<Booking> {
  const res = await fetch(`${API_BASE}/bookings/${pnr}/cancel`, {
    method: "POST"
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Failed to cancel booking");
  }
  return res.json();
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
