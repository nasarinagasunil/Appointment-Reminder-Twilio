import { NextResponse } from "next/server";
import { newAppointmentSchema } from "@/lib/validation";
import {
  createAppointment,
  listAppointments,
  markConfirmationSent,
} from "@/lib/appointments";
import { confirmationMessage, sendSms } from "@/lib/twilio";

// Always run fresh — never cache the appointment list.
export const dynamic = "force-dynamic";

/** GET /api/appointments → { appointments: Appointment[] } */
export async function GET() {
  try {
    const appointments = await listAppointments();
    return NextResponse.json({ appointments });
  } catch (err) {
    console.error("[GET /api/appointments]", err);
    return NextResponse.json(
      { error: "Failed to load appointments." },
      { status: 500 },
    );
  }
}

/** POST /api/appointments → validate, save, return the new row. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = newAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    // 1) Persist first — a failed SMS must never lose the appointment.
    const appointment = await createAppointment(parsed.data);

    // 2) Send the confirmation SMS, then flag it (so we never double-send).
    const sms = await sendSms(
      appointment.phone,
      confirmationMessage(appointment.customer_name, appointment.appointment_time),
    );
    if (sms.ok) {
      await markConfirmationSent(appointment.id);
      appointment.confirmation_sent = true;
    }

    return NextResponse.json(
      { appointment, message: sms },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/appointments]", err);
    return NextResponse.json(
      { error: "Failed to save appointment." },
      { status: 500 },
    );
  }
}
