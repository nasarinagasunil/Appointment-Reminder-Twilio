import { listDueReminders, markReminderSent } from "@/lib/appointments";
import { reminderMessage, sendSms } from "@/lib/twilio";

export type ReminderSweep = {
  checked: number;
  sent: number;
  failed: number;
  details: {
    id: string;
    name: string;
    ok: boolean;
    simulated?: boolean;
    error?: string;
  }[];
};

/**
 * The core of the bonus feature: find appointments due within the hour, send a
 * reminder for each, and flag them so they are never reminded twice.
 *
 * Shared by the cron API route, the dashboard button, and the auto-sweep — so
 * all three behave identically.
 */
export async function runReminderSweep(): Promise<ReminderSweep> {
  const due = await listDueReminders();
  const details: ReminderSweep["details"] = [];
  let sent = 0;
  let failed = 0;

  for (const appt of due) {
    const res = await sendSms(
      appt.phone,
      reminderMessage(appt.customer_name, appt.appointment_time),
    );

    if (res.ok) {
      await markReminderSent(appt.id); // flag only after a successful send
      sent += 1;
      details.push({
        id: appt.id,
        name: appt.customer_name,
        ok: true,
        simulated: res.simulated,
      });
    } else {
      failed += 1;
      details.push({
        id: appt.id,
        name: appt.customer_name,
        ok: false,
        error: res.error,
      });
    }
  }

  return { checked: due.length, sent, failed, details };
}
