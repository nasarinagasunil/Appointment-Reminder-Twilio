import { z } from "zod";

// E.164: a leading "+" and 8–15 digits, first digit non-zero.
const E164 = /^\+[1-9]\d{7,14}$/;

/**
 * Server-side validation for a new booking. The form validates too, but we
 * never trust the client — every POST is re-checked here before it touches
 * the database.
 */
export const newAppointmentSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(1, "Customer name is required.")
    .max(100, "Name is too long."),
  phone: z
    .string()
    .trim()
    .regex(E164, "Phone must be E.164 format, e.g. +9198XXXXXXXX."),
  appointment_time: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date/time.")
    .refine(
      (v) => new Date(v).getTime() >= Date.now() - 60_000,
      "Appointment time can't be in the past.",
    ),
});

export type NewAppointmentInput = z.infer<typeof newAppointmentSchema>;
