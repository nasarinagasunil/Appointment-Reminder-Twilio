"use client";

import { useState, type FormEvent } from "react";
import type { NewAppointment } from "@/lib/types";

type Errors = Partial<Record<"name" | "phone" | "time", string>>;

// E.164: a leading "+" and 8–15 digits, first digit non-zero.
const E164 = /^\+[1-9]\d{7,14}$/;

export function AppointmentForm({
  onAdd,
}: {
  onAdd: (appointment: NewAppointment) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [time, setTime] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [justBooked, setJustBooked] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the customer's name.";
    if (!E164.test(phone.trim()))
      next.phone = "Use international format, e.g. +9198XXXXXXXX.";
    if (!time) next.time = "Pick a date and time.";
    else if (new Date(time).getTime() < Date.now())
      next.time = "That time is in the past.";
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const result = await onAdd({
      customer_name: name.trim(),
      phone: phone.trim(),
      appointment_time: new Date(time).toISOString(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error ?? "Could not save the appointment.");
      return;
    }

    setName("");
    setPhone("");
    setTime("");
    setJustBooked(true);
    window.setTimeout(() => setJustBooked(false), 2600);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <Field label="Customer name" error={errors.name} htmlFor="name">
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Asha Menon"
          disabled={submitting}
          className={inputClass(!!errors.name)}
        />
      </Field>

      <Field
        label="Phone number"
        error={errors.phone}
        htmlFor="phone"
        hint="International format with country code"
      >
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+9198XXXXXXXX"
          disabled={submitting}
          className={inputClass(!!errors.phone)}
        />
      </Field>

      <Field label="Appointment time" error={errors.time} htmlFor="time">
        <input
          id="time"
          type="datetime-local"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          disabled={submitting}
          className={inputClass(!!errors.time)}
        />
      </Field>

      <button
        type="submit"
        disabled={submitting}
        className="group relative mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 font-medium text-paper-card shadow-sm transition-all hover:bg-forest-bright hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? "Booking…" : "Book & send confirmation"}
        {!submitting && (
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-0.5"
          >
            →
          </span>
        )}
      </button>

      {serverError && (
        <p className="text-sm font-medium text-clay" role="alert">
          {serverError}
        </p>
      )}

      <p
        aria-live="polite"
        className={`min-h-5 text-sm text-forest transition-opacity ${
          justBooked ? "opacity-100" : "opacity-0"
        }`}
      >
        ✓ Appointment booked &amp; saved.
      </p>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <span className="text-xs font-medium text-clay">{error}</span>
      ) : hint ? (
        <span className="text-xs text-ink-faint">{hint}</span>
      ) : null}
    </div>
  );
}

function inputClass(hasError: boolean): string {
  return [
    "w-full rounded-xl border bg-paper/60 px-3.5 py-2.5 text-ink",
    "placeholder:text-ink-faint outline-none transition-shadow",
    "focus:border-forest focus:ring-4 focus:ring-forest/10",
    "disabled:opacity-60",
    hasError ? "border-clay/60 ring-2 ring-clay/15" : "border-line",
  ].join(" ");
}
