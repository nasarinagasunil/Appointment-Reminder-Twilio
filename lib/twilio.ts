import twilio from "twilio";
import { formatWhen } from "@/lib/format";

export type SendResult = {
  ok: boolean;
  sid?: string;
  simulated?: boolean;
  error?: string;
};

/**
 * Send an SMS via Twilio — the ONE place a real message is sent.
 *
 * If Twilio env vars are missing, we don't crash: we "simulate" the send by
 * logging it. That keeps the app fully working before credentials are wired in
 * and clearly marks where the real send happens.
 */
export async function sendSms(to: string, body: string): Promise<SendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    console.log(`[SMS:SIMULATED] → ${to}\n${body}`);
    return { ok: true, simulated: true };
  }

  try {
    // ---- Real Twilio send happens here ----
    const client = twilio(accountSid, authToken);
    const message = await client.messages.create({ to, from, body });
    console.log(`[SMS:SENT] sid=${message.sid} → ${to}`);
    return { ok: true, sid: message.sid };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown Twilio error";
    console.error(`[SMS:FAILED] → ${to}: ${error}`);
    return { ok: false, error };
  }
}

/** Wording for the booking confirmation text. */
export function confirmationMessage(name: string, appointmentTimeIso: string): string {
  return `Hi ${name}, your appointment is confirmed for ${formatWhen(
    appointmentTimeIso,
  )}. See you then! — Cadence`;
}

/** Wording for the 1-hour reminder text (used in Step 5). */
export function reminderMessage(name: string, appointmentTimeIso: string): string {
  return `Reminder: Hi ${name}, your appointment is coming up at ${formatWhen(
    appointmentTimeIso,
  )} (within the hour). See you soon! — Cadence`;
}
