-- Appointment reminder system — database schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query → Run).

create table if not exists appointments (
  id                 uuid primary key default gen_random_uuid(),
  customer_name      text        not null,
  phone              text        not null,            -- E.164 format, e.g. +9198XXXXXXXX
  appointment_time   timestamptz not null,
  confirmation_sent  boolean     not null default false,
  reminder_sent      boolean     not null default false,
  status             text        not null default 'booked',
  created_at         timestamptz not null default now()
);

-- Speeds up the reminder query that looks for appointments in the next hour.
create index if not exists appointments_appointment_time_idx
  on appointments (appointment_time);
