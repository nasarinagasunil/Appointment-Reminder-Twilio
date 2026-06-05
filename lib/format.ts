import type { Appointment } from "@/lib/types";

/** "Thu, Jun 5, 2:30 PM" — friendly absolute time for display. */
export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "in 2h 10m" / "in 45m" / "3h ago" — relative distance from now. */
export function relativeTo(iso: string, now: number = Date.now()): string {
  const diffMs = new Date(iso).getTime() - now;
  const future = diffMs >= 0;
  let mins = Math.round(Math.abs(diffMs) / 60000);

  if (mins < 1) return future ? "now" : "just now";

  const days = Math.floor(mins / 1440);
  mins -= days * 1440;
  const hours = Math.floor(mins / 60);
  mins -= hours * 60;

  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins && !days) parts.push(`${mins}m`);

  const span = parts.slice(0, 2).join(" ");
  return future ? `in ${span}` : `${span} ago`;
}

/** How many appointments are still in the future. Kept out of component render
 *  so the current-time read stays out of the React purity path. */
export function countUpcoming(
  appointments: Appointment[],
  now: number = Date.now(),
): number {
  return appointments.filter(
    (a) => new Date(a.appointment_time).getTime() >= now,
  ).length;
}

export type AppointmentStatus = {
  label: string;
  /** Tailwind classes for the badge. */
  tone: string;
};

/**
 * Human-facing status derived from the send flags + timing.
 * Centralised here so the badge logic lives in one place.
 */
export function statusOf(a: Appointment, now: number = Date.now()): AppointmentStatus {
  const start = new Date(a.appointment_time).getTime();
  const isPast = start < now;
  const withinHour = !isPast && start - now <= 60 * 60 * 1000;

  if (isPast) {
    return { label: "Completed", tone: "bg-ink/5 text-ink-soft ring-ink/10" };
  }
  if (a.reminder_sent) {
    return { label: "Reminded", tone: "bg-clay-soft text-clay ring-clay/20" };
  }
  if (withinHour) {
    return { label: "Within 1 hour", tone: "bg-gold/15 text-gold ring-gold/25" };
  }
  if (a.confirmation_sent) {
    return { label: "Confirmed", tone: "bg-forest/10 text-forest ring-forest/20" };
  }
  return { label: "Pending", tone: "bg-ink/5 text-ink-soft ring-ink/10" };
}
