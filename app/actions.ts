"use server";

import { runReminderSweep, type ReminderSweep } from "@/lib/reminders";

/**
 * Server action used by the dashboard ("Run reminders now" button and the
 * background auto-sweep). Runs the same reminder logic as the cron route, but
 * is invoked same-origin from our own UI, so it needs no secret.
 */
export async function runRemindersAction(): Promise<ReminderSweep> {
  return runReminderSweep();
}
