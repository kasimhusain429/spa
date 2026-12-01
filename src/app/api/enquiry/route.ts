import { branches, brand, enquiryOptions, plans } from "@/content/spa";

/**
 * Booking enquiry endpoint.
 *
 * Green Day Spa has no public booking API, so this validates the request and,
 * when ENQUIRY_WEBHOOK_URL is configured (e.g. a CRM, Zapier/Make hook, or an
 * email relay), forwards it there. Without a destination it reports
 * `delivered: false` and the client hands the guest a prefilled email / call
 * instead. Nothing here ever confirms an appointment.
 */

export type EnquiryPayload = {
  treatment: string;
  plan?: string;
  branch: string;
  date: string;
  time: string;
  guests: number;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
};

const PHONE = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

function validate(body: Partial<EnquiryPayload>) {
  const errors: Record<string, string> = {};
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  if (!enquiryOptions.some((o) => o.value === body.treatment)) errors.treatment = "Choose a treatment or enquiry type.";
  if (body.treatment === "membership" && !plans.some((p) => p.slug === body.plan)) errors.plan = "Choose a membership plan.";
  if (!branches.some((b) => b.id === body.branch)) errors.branch = "Choose a branch.";

  const date = str(body.date);
  if (!DATE.test(date)) errors.date = "Choose a date.";
  else {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(`${date}T00:00:00`);
    // One day of slack: the guest's local "today" may be ahead of the server's.
    if (Number.isNaN(d.getTime()) || d < new Date(today.getTime() - 86_400_000)) errors.date = "Choose today or a later date.";
  }

  const time = str(body.time);
  if (!TIME.test(time) || time < brand.hoursShort.open || time >= brand.hoursShort.close) {
    errors.time = "Choose a time within opening hours.";
  }

  if (body.guests !== 1 && body.guests !== 2) errors.guests = "Choose 1 or 2 guests.";

  const name = str(body.name);
  if (name.length < 2 || name.length > 80) errors.name = "Enter your name.";

  const phone = str(body.phone).replace(/[\s()-]/g, "");
  if (!PHONE.test(phone)) errors.phone = "Enter a 10-digit Indian mobile number.";

  const email = str(body.email);
  if (email && (!EMAIL.test(email) || email.length > 120)) errors.email = "Enter a valid email or leave it empty.";

  if (str(body.notes).length > 500) errors.notes = "Keep notes under 500 characters.";

  return {
    errors,
    clean: {
      treatment: body.treatment!,
      plan: body.treatment === "membership" ? body.plan : undefined,
      branch: body.branch!,
      date,
      time,
      guests: body.guests!,
      name,
      phone,
      email: email || undefined,
      notes: str(body.notes) || undefined,
    } satisfies EnquiryPayload,
  };
}

export async function POST(request: Request) {
  let body: Partial<EnquiryPayload>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, errors: { form: "The request could not be read." } }, { status: 400 });
  }

  const { errors, clean } = validate(body);
  if (Object.keys(errors).length) {
    return Response.json({ ok: false, errors }, { status: 400 });
  }

  const reference = `GDS-${Date.now().toString(36).toUpperCase()}`;
  const destination = process.env.ENQUIRY_WEBHOOK_URL;

  if (!destination) {
    return Response.json({ ok: true, delivered: false, reference });
  }

  try {
    const res = await fetch(destination, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, receivedAt: new Date().toISOString(), ...clean }),
      signal: AbortSignal.timeout(8000),
    });
    return Response.json({ ok: true, delivered: res.ok, reference });
  } catch {
    return Response.json({ ok: true, delivered: false, reference });
  }
}
