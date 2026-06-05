import { NextResponse } from "next/server";
import { runReminderSweep } from "@/lib/reminders";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/reminders
 *
 * Sends reminders for appointments within the next hour. Meant to be called on
 * a schedule. If CRON_SECRET is set, the caller must send
 * `Authorization: Bearer <CRON_SECRET>` — this is exactly what Vercel Cron does
 * automatically when CRON_SECRET is configured.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await runReminderSweep();
    console.log(
      `[CRON] reminders checked=${result.checked} sent=${result.sent} failed=${result.failed}`,
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("[CRON] reminder sweep failed", err);
    return NextResponse.json(
      { error: "Reminder sweep failed." },
      { status: 500 },
    );
  }
}
