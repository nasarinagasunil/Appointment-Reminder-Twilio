/**
 * One appointment record. Mirrors the `appointments` table in
 * supabase/schema.sql so the same shape flows UI ↔ API ↔ database.
 */
export type Appointment = {
  id: string;
  customer_name: string;
  phone: string; // E.164, e.g. +9198XXXXXXXX
  appointment_time: string; // ISO 8601 timestamp
  confirmation_sent: boolean;
  reminder_sent: boolean;
  status: string; // "booked" for now
  created_at: string; // ISO 8601 timestamp
};

/** The fields a user supplies when booking (everything else is derived). */
export type NewAppointment = {
  customer_name: string;
  phone: string;
  appointment_time: string; // ISO 8601 timestamp
};
