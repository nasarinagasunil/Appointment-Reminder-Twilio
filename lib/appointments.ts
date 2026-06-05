import { getSupabaseAdmin } from "@/lib/supabase";
import type { Appointment, NewAppointment } from "@/lib/types";

const TABLE = "appointments";

/** All appointments, newest booking first. */
export async function listAppointments(): Promise<Appointment[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Appointment[];
}

/** Insert a new appointment and return the saved row. */
export async function createAppointment(
  input: NewAppointment,
): Promise<Appointment> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      customer_name: input.customer_name,
      phone: input.phone,
      appointment_time: input.appointment_time,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Appointment;
}

/** Flag an appointment's confirmation SMS as sent (idempotency guard). */
export async function markConfirmationSent(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from(TABLE)
    .update({ confirmation_sent: true })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

/**
 * Appointments that are due for a reminder: starting between now and
 * `withinMs` from now, not yet reminded, still booked. The reminder_sent
 * filter is what makes the sweep idempotent.
 */
export async function listDueReminders(
  withinMs: number = 60 * 60 * 1000,
): Promise<Appointment[]> {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const until = new Date(now.getTime() + withinMs);

  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .eq("reminder_sent", false)
    .eq("status", "booked")
    .gte("appointment_time", now.toISOString())
    .lte("appointment_time", until.toISOString())
    .order("appointment_time", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Appointment[];
}

/** Flag an appointment's reminder SMS as sent (idempotency guard). */
export async function markReminderSent(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from(TABLE)
    .update({ reminder_sent: true })
    .eq("id", id);

  if (error) throw new Error(error.message);
}
