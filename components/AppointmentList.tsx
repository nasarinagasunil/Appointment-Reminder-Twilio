import type { Appointment } from "@/lib/types";
import { formatWhen, relativeTo, statusOf } from "@/lib/format";

export function AppointmentList({
  appointments,
}: {
  appointments: Appointment[];
}) {
  if (appointments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-paper-card/50 px-6 py-14 text-center">
        <p className="font-display text-lg text-ink">No appointments yet</p>
        <p className="mt-1 text-sm text-ink-soft">
          Book one on the left and it will appear here instantly.
        </p>
      </div>
    );
  }

  return (
    <ol className="flex flex-col gap-3">
      {appointments.map((appointment, index) => (
        <AppointmentRow
          key={appointment.id}
          appointment={appointment}
          index={index}
        />
      ))}
    </ol>
  );
}

function AppointmentRow({
  appointment,
  index,
}: {
  appointment: Appointment;
  index: number;
}) {
  const status = statusOf(appointment);
  const initials = appointment.customer_name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <li
      className="animate-rise rounded-2xl border border-line bg-paper-card px-4 py-4 shadow-[0_1px_0_rgba(33,31,26,0.03)] transition-shadow hover:shadow-md sm:px-5"
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest/10 font-display text-sm font-semibold text-forest"
        >
          {initials || "—"}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <p className="truncate font-display text-lg leading-tight text-ink">
              {appointment.customer_name}
            </p>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${status.tone}`}
            >
              {status.label}
            </span>
          </div>

          <p className="mt-1 text-sm text-ink-soft">
            <span className="text-ink">{formatWhen(appointment.appointment_time)}</span>
            <span className="mx-1.5 text-ink-faint">·</span>
            {relativeTo(appointment.appointment_time)}
          </p>

          <p className="mt-0.5 font-sans text-xs tracking-wide text-ink-faint">
            {appointment.phone}
          </p>
        </div>
      </div>
    </li>
  );
}
