"use client";

import { useCallback, useEffect, useState } from "react";
import { AppointmentForm } from "@/components/AppointmentForm";
import { AppointmentList } from "@/components/AppointmentList";
import { runRemindersAction } from "@/app/actions";
import { countUpcoming } from "@/lib/format";
import type { Appointment, NewAppointment } from "@/lib/types";

// How often the dashboard auto-checks for due reminders while it is open.
const AUTO_SWEEP_MS = 60_000;

export default function Home() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);

  // Pull the live list from the database via our API route.
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      if (!res.ok) throw new Error("request failed");
      const data = await res.json();
      setAppointments(data.appointments ?? []);
      setLoadError(null);
    } catch {
      setLoadError("Couldn't load appointments. Is the dev server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial load. refresh() sets state only after an awaited fetch, so this is
    // a normal data-fetch-on-mount, not a synchronous render loop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  async function handleAdd(
    input: NewAppointment,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false, error: data.error ?? "Something went wrong." };
      }
      await refresh(); // pull the live list so the new row appears
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error — please try again." };
    }
  }

  // Manual trigger for the 1-hour reminder sweep (with a result message).
  const runReminders = useCallback(
    async (manual: boolean) => {
      if (manual) {
        setReminderBusy(true);
        setReminderMsg(null);
      }
      try {
        const result = await runRemindersAction();
        if (manual) {
          setReminderMsg(
            result.checked === 0
              ? "No appointments due within the next hour."
              : `Sent ${result.sent} reminder(s)${
                  result.failed ? `, ${result.failed} failed` : ""
                }.`,
          );
        }
        if (result.sent > 0) await refresh();
      } catch {
        if (manual) setReminderMsg("Reminder sweep failed — check the server logs.");
      } finally {
        if (manual) setReminderBusy(false);
      }
    },
    [refresh],
  );

  // Background auto-sweep: makes reminders fire on their own while the page is open.
  useEffect(() => {
    const id = window.setInterval(() => runReminders(false), AUTO_SWEEP_MS);
    return () => window.clearInterval(id);
  }, [runReminders]);

  const upcoming = countUpcoming(appointments);

  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col px-5 sm:px-8">
      <Header />

      <main className="grid flex-1 gap-8 pb-16 lg:grid-cols-12 lg:gap-12">
        {/* Booking form */}
        <section className="lg:col-span-5">
          <div className="lg:sticky lg:top-8">
            <p className="eyebrow">Book</p>
            <h2 className="mt-2 font-display text-2xl text-ink">
              New appointment
            </h2>
            <p className="mt-1 mb-6 text-sm text-ink-soft">
              We&apos;ll text the customer a confirmation right away.
            </p>
            <div className="animate-rise rounded-3xl border border-line bg-paper-card/80 p-5 shadow-sm sm:p-6">
              <AppointmentForm onAdd={handleAdd} />
            </div>
          </div>
        </section>

        {/* Live ledger */}
        <section className="lg:col-span-7">
          <div className="mb-2 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Today&apos;s desk</p>
              <h2 className="mt-2 font-display text-2xl text-ink">
                Appointments
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-forest/10 px-3 py-1 text-sm font-medium text-forest">
                {upcoming} upcoming
              </span>
              <button
                type="button"
                onClick={() => runReminders(true)}
                disabled={reminderBusy}
                className="rounded-full border border-line bg-paper-card px-3 py-1 text-sm font-medium text-ink-soft transition-colors hover:border-clay/50 hover:text-clay disabled:opacity-60"
                title="Send reminders for appointments within the next hour"
              >
                {reminderBusy ? "Checking…" : "Run reminders now"}
              </button>
            </div>
          </div>

          <p
            aria-live="polite"
            className={`mb-5 min-h-5 text-sm text-ink-soft transition-opacity ${
              reminderMsg ? "opacity-100" : "opacity-0"
            }`}
          >
            {reminderMsg}
          </p>

          {loading ? (
            <LoadingState />
          ) : loadError ? (
            <ErrorState message={loadError} />
          ) : (
            <AppointmentList appointments={appointments} />
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between py-8">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid h-9 w-9 place-items-center rounded-xl bg-forest font-display text-lg font-semibold text-paper-card"
        >
          C
        </span>
        <div className="leading-tight">
          <p className="font-display text-xl text-ink">Cadence</p>
          <p className="text-xs text-ink-faint">Appointment desk</p>
        </div>
      </div>
      <span className="hidden rounded-full border border-line bg-paper-card/60 px-3 py-1 text-xs font-medium text-ink-soft sm:inline">
        SMS confirmations &amp; 1-hour reminders
      </span>
    </header>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-2xl border border-line bg-paper-card/60"
        />
      ))}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-clay/30 bg-clay-soft/40 px-6 py-10 text-center">
      <p className="font-display text-lg text-clay">{message}</p>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line py-6 text-xs text-ink-faint">
      Live data from Supabase · automatic SMS confirmations &amp; 1-hour reminders.
    </footer>
  );
}
