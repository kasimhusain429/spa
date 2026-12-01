"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { brand, branches, enquiryOptions, formatPhone, plans, treatments } from "@/content/spa";
import { openOverlay } from "@/lib/ui";
import s from "./Booking.module.css";

type Form = {
  treatment: string;
  plan: string;
  branch: string;
  date: string;
  time: string;
  guests: 1 | 2;
  name: string;
  phone: string;
  email: string;
  notes: string;
};
type Errors = Partial<Record<keyof Form | "form", string>>;

const STEPS = ["Ritual", "Branch and time", "Your details", "Review"];
const STEP_FIELDS: (keyof Form)[][] = [["treatment", "plan"], ["branch", "date", "time"], ["name", "phone", "email", "notes"], []];

const SLOT_GROUPS = [
  { label: "Morning", from: "10:00", to: "12:30" },
  { label: "Afternoon", from: "13:00", to: "16:30" },
  { label: "Evening", from: "17:00", to: "20:30" },
];
const ALL_SLOTS = (() => {
  const out: string[] = [];
  for (let m = 10 * 60; m <= 20 * 60 + 30; m += 30) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
})();

const otherOptions = enquiryOptions.filter((o) => !treatments.some((t) => t.slug === o.value));
const labelFor = (value: string) => enquiryOptions.find((o) => o.value === value)?.label ?? "";
const localISO = (d: Date) => d.toLocaleDateString("en-CA");
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
};
const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

const PHONE = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const noopSubscribe = () => () => {};

function check(form: Form, fields: (keyof Form)[], today: string): Errors {
  const e: Errors = {};
  const has = (f: keyof Form) => fields.includes(f);
  if (has("treatment") && !form.treatment) e.treatment = "Choose what you'd like to book.";
  if (has("plan") && form.treatment === "membership" && !form.plan) e.plan = "Choose a membership plan.";
  if (has("branch") && !form.branch) e.branch = "Choose a branch.";
  if (has("date") && (!form.date || (today && form.date < today))) e.date = "Choose today or a later date.";
  if (has("time") && !form.time) e.time = "Choose a preferred time.";
  if (has("name") && form.name.trim().length < 2) e.name = "Enter your name.";
  if (has("phone") && !PHONE.test(form.phone.replace(/[\s()-]/g, ""))) e.phone = "Enter a 10-digit Indian mobile number.";
  if (has("email") && form.email.trim() && !EMAIL.test(form.email.trim())) e.email = "Enter a valid email or leave it empty.";
  if (has("notes") && form.notes.length > 500) e.notes = "Keep notes under 500 characters.";
  return e;
}

export default function BookingFlow({ initialTreatment, initialPlan }: { initialTreatment?: string; initialPlan?: string }) {
  const startTreatment = enquiryOptions.some((o) => o.value === initialTreatment) ? initialTreatment! : "";
  const startPlan = plans.some((p) => p.slug === initialPlan) ? initialPlan! : "";

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({
    treatment: startTreatment,
    plan: startPlan,
    branch: "",
    date: "",
    time: "",
    guests: startTreatment === "couples" ? 2 : 1,
    name: "",
    phone: "",
    email: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ delivered: boolean; reference: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Dates depend on the guest's clock: the server renders "" / 0 and the
  // client fills them in during hydration without a mismatch.
  const today = useSyncExternalStore(noopSubscribe, () => localISO(new Date()), () => "");
  const now = useSyncExternalStore(
    noopSubscribe,
    () => {
      const d = new Date();
      return d.getHours() * 60 + d.getMinutes();
    },
    () => 0,
  );

  const maxDate = useMemo(() => {
    if (!today) return undefined;
    const d = new Date(`${today}T00:00:00`);
    d.setDate(d.getDate() + 60);
    return localISO(d);
  }, [today]);
  const tomorrow = useMemo(() => {
    if (!today) return "";
    const d = new Date(`${today}T00:00:00`);
    d.setDate(d.getDate() + 1);
    return localISO(d);
  }, [today]);

  // Leave an hour so the branch can call back before the slot.
  const slotPast = (date: string, slot: string) => {
    if (date !== today) return false;
    const [h, m] = slot.split(":").map(Number);
    return h * 60 + m < now + 60;
  };
  const slotDisabled = (slot: string) => slotPast(form.date, slot);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "date" && f.time && slotPast(value as string, f.time)) next.time = "";
      if (key === "treatment" && value === "couples") next.guests = 2;
      return next;
    });
    setErrors((e) => {
      const n = { ...e };
      delete n[key];
      delete n.form;
      return n;
    });
  };

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true'], [data-invalid='true']")?.focus(),
    );

  const next = () => {
    const e = check(form, STEP_FIELDS[step], today);
    if (Object.keys(e).length) {
      setErrors(e);
      focusFirstError();
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    const all = check(form, STEP_FIELDS.flat(), today);
    if (Object.keys(all).length) {
      setErrors(all);
      setStep(STEP_FIELDS.findIndex((fs) => fs.some((f) => f in all)));
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          plan: form.treatment === "membership" ? form.plan : undefined,
          email: form.email.trim() || undefined,
          notes: form.notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        const e: Errors = data.errors ?? { form: "The enquiry could not be sent. Try again, or call your branch." };
        setErrors(e);
        const idx = STEP_FIELDS.findIndex((fs) => fs.some((f) => f in e));
        if (idx >= 0) setStep(idx);
        return;
      }
      setResult({ delivered: data.delivered, reference: data.reference });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors({ form: "No connection. Check your internet, or call your branch to book." });
    } finally {
      setSending(false);
    }
  };

  const branch = branches.find((b) => b.id === form.branch);
  const plan = plans.find((p) => p.slug === form.plan);
  const ritual = form.treatment === "membership" && plan ? `Membership: ${plan.name} plan` : labelFor(form.treatment);

  const summary = [
    `Enquiry: ${ritual}`,
    `Branch: ${branch?.name ?? ""}`,
    `Preferred: ${form.date ? fmtDate(form.date) : ""}, ${form.time ? fmtTime(form.time) : ""}`,
    `Guests: ${form.guests}`,
    `Name: ${form.name}`,
    `Phone: ${form.phone}`,
    form.email ? `Email: ${form.email}` : "",
    form.notes ? `Notes: ${form.notes}` : "",
    result ? `Reference: ${result.reference}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const mailto = `mailto:${brand.email}?subject=${encodeURIComponent(`Booking enquiry: ${ritual}`)}&body=${encodeURIComponent(summary)}`;

  const err = (k: keyof Form) =>
    errors[k] ? (
      <p className={`${s.error} ui-sm`} id={`${k}-error`} role="alert">
        {errors[k]}
      </p>
    ) : null;

  return (
    <div className={s.page}>
      <aside className={s.side}>
        <div className={s.sideInner}>
          <h1 className={`${s.title} display`}>{result ? (result.delivered ? "Enquiry sent" : "One last step") : "Book your ritual"}</h1>
          {!result && (
            <ol className={s.steps}>
              {STEPS.map((label, i) => (
                <li key={label} className={i === step ? s.current : i < step ? s.done : ""} aria-current={i === step ? "step" : undefined}>
                  <span className={s.stepNum}>{i < step ? <Check aria-hidden="true" /> : String(i + 1).padStart(2, "0")}</span>
                  <span className="ui">{label}</span>
                </li>
              ))}
            </ol>
          )}
          <div className={s.facts}>
            <p className="ui-sm">{brand.hours}</p>
            <p className="ui-sm">{brand.helplineHours}</p>
            <p className="ui-sm">{brand.availability}</p>
            <button type="button" className="pill pill--ghost" onClick={() => openOverlay("branches")}>
              Call a branch
            </button>
          </div>
        </div>
      </aside>

      <section className={s.main} aria-live="polite">
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="result"
              className={s.result}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.24, 1, 0.36, 1] }}
            >
              {result.delivered ? (
                <>
                  <p className={`${s.lead} display`}>
                    {branch?.name} will call {formatPhone(form.phone)} to confirm your slot.
                  </p>
                  <p className="body-copy">
                    This is a request, not a confirmed booking. {brand.responseOnline} {brand.availability}
                  </p>
                </>
              ) : (
                <>
                  <p className={`${s.lead} display`}>Send this to the spa to request your slot.</p>
                  <p className="body-copy">
                    Online enquiries aren&apos;t connected to the spa&apos;s inbox yet, so nothing has been booked. Email the
                    details below or call {branch?.name ?? "your branch"} directly. {brand.responseEmail}
                  </p>
                </>
              )}
              <pre className={`${s.summary} ui-sm`}>{summary}</pre>
              <div className={s.actions}>
                {!result.delivered && (
                  <a href={mailto} className="pill">
                    Send by email
                  </a>
                )}
                {branch && (
                  <a href={`tel:${branch.phones[0]}`} className="pill pill--brass">
                    Call {branch.name}
                  </a>
                )}
                {!result.delivered && (
                  <button
                    type="button"
                    className="pill pill--ghost"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(summary);
                        setCopied(true);
                      } catch {
                        setCopied(false);
                      }
                    }}
                  >
                    {copied ? "Copied" : "Copy details"}
                  </button>
                )}
              </div>
              <Link href="/" className={`${s.home} ui u-link`}>
                Back to the home page
              </Link>
            </motion.div>
          ) : (
            <motion.form
              key={step}
              ref={formRef}
              className={s.form}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (step < STEPS.length - 1) next();
                else submit();
              }}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.6, ease: [0.24, 1, 0.36, 1] }}
            >
              {step === 0 && (
                <>
                  <fieldset className={s.fieldset} aria-describedby={errors.treatment ? "treatment-error" : undefined}>
                    <legend className={`${s.legend} display`}>What would you like?</legend>
                    <div className={s.chips}>
                      {treatments.map((t) => (
                        <label key={t.slug} className={s.chip}>
                          <input
                            type="radio"
                            name="treatment"
                            value={t.slug}
                            checked={form.treatment === t.slug}
                            onChange={() => set("treatment", t.slug)}
                            data-invalid={!!errors.treatment}
                          />
                          <span>{t.name}</span>
                        </label>
                      ))}
                    </div>
                    <p className={`${s.groupLabel} ui-sm`}>Or</p>
                    <div className={s.chips}>
                      {otherOptions.map((o) => (
                        <label key={o.value} className={s.chip}>
                          <input
                            type="radio"
                            name="treatment"
                            value={o.value}
                            checked={form.treatment === o.value}
                            onChange={() => set("treatment", o.value)}
                            data-invalid={!!errors.treatment}
                          />
                          <span>{o.label}</span>
                        </label>
                      ))}
                    </div>
                    {err("treatment")}
                  </fieldset>

                  {form.treatment === "membership" && (
                    <fieldset className={s.fieldset}>
                      <legend className={`${s.legendSm} display`}>Which plan?</legend>
                      <div className={s.cards}>
                        {plans.map((p) => (
                          <label key={p.slug} className={s.card}>
                            <input
                              type="radio"
                              name="plan"
                              value={p.slug}
                              checked={form.plan === p.slug}
                              onChange={() => set("plan", p.slug)}
                              data-invalid={!!errors.plan}
                            />
                            <span className={s.cardBody}>
                              <span className="display">{p.name}</span>
                              <span className="ui-sm">
                                {p.sessions} sessions, valid {p.validity}
                              </span>
                              <span className={`${s.cardPrice} display`}>₹{p.price}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                      {err("plan")}
                    </fieldset>
                  )}
                </>
              )}

              {step === 1 && (
                <>
                  <fieldset className={s.fieldset}>
                    <legend className={`${s.legend} display`}>Which branch?</legend>
                    <div className={s.cards}>
                      {branches.map((b) => (
                        <label key={b.id} className={s.card}>
                          <input
                            type="radio"
                            name="branch"
                            value={b.id}
                            checked={form.branch === b.id}
                            onChange={() => set("branch", b.id)}
                            data-invalid={!!errors.branch}
                          />
                          <span className={s.cardBody}>
                            <span className="display">{b.name}</span>
                            <span className={`${s.addr} ui-sm`}>{b.address}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                    {err("branch")}
                  </fieldset>

                  <fieldset className={s.fieldset}>
                    <legend className={`${s.legendSm} display`}>Preferred date</legend>
                    <div className={s.dateRow}>
                      <button type="button" className={`${s.quick} ${form.date === today ? s.on : ""}`} onClick={() => set("date", today)} disabled={!today}>
                        Today
                      </button>
                      <button type="button" className={`${s.quick} ${form.date === tomorrow ? s.on : ""}`} onClick={() => set("date", tomorrow)} disabled={!today}>
                        Tomorrow
                      </button>
                      <label className={s.dateField}>
                        <span className="sr-only">Pick a date</span>
                        <input
                          type="date"
                          value={form.date}
                          min={today || undefined}
                          max={maxDate}
                          onChange={(e) => set("date", e.target.value)}
                          aria-invalid={!!errors.date}
                          aria-describedby={errors.date ? "date-error" : undefined}
                        />
                      </label>
                    </div>
                    {err("date")}
                  </fieldset>

                  <fieldset className={s.fieldset} aria-describedby="time-hint">
                    <legend className={`${s.legendSm} display`}>Preferred start time</legend>
                    <p id="time-hint" className={`${s.hint} ui-sm`}>
                      The branch confirms what&apos;s available when they call.
                    </p>
                    {SLOT_GROUPS.map((g) => (
                      <div key={g.label} className={s.slotGroup}>
                        <p className={`${s.groupLabel} ui-sm`}>{g.label}</p>
                        <div className={s.slots}>
                          {ALL_SLOTS.filter((t) => t >= g.from && t <= g.to).map((t) => (
                            <label key={t} className={`${s.chip} ${s.slot}`}>
                              <input
                                type="radio"
                                name="time"
                                value={t}
                                checked={form.time === t}
                                disabled={slotDisabled(t)}
                                onChange={() => set("time", t)}
                                data-invalid={!!errors.time}
                              />
                              <span>{fmtTime(t)}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    {err("time")}
                  </fieldset>
                </>
              )}

              {step === 2 && (
                <fieldset className={s.fieldset}>
                  <legend className={`${s.legend} display`}>Your details</legend>
                  <div className={s.fields}>
                    <label className={s.field}>
                      <span className="ui-sm">Name</span>
                      <input
                        type="text"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => set("name", e.target.value)}
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? "name-error" : undefined}
                      />
                      {err("name")}
                    </label>
                    <label className={s.field}>
                      <span className="ui-sm">Mobile number</span>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="98765 43210"
                        value={form.phone}
                        onChange={(e) => set("phone", e.target.value)}
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                      />
                      {err("phone")}
                    </label>
                    <label className={s.field}>
                      <span className="ui-sm">Email (optional)</span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => set("email", e.target.value)}
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "email-error" : undefined}
                      />
                      {err("email")}
                    </label>
                    <div className={s.field}>
                      <span className="ui-sm" id="guests-label">
                        Guests
                      </span>
                      <div className={s.segment} role="radiogroup" aria-labelledby="guests-label">
                        {([1, 2] as const).map((g) => (
                          <label key={g} className={s.chip}>
                            <input type="radio" name="guests" checked={form.guests === g} onChange={() => set("guests", g)} />
                            <span>{g === 1 ? "Just me" : "Two of us"}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <label className={`${s.field} ${s.wide}`}>
                      <span className="ui-sm">Anything we should know? (optional)</span>
                      <textarea
                        rows={4}
                        maxLength={500}
                        placeholder="Pressure preference, areas to avoid, therapist preference…"
                        value={form.notes}
                        onChange={(e) => set("notes", e.target.value)}
                        aria-invalid={!!errors.notes}
                      />
                      {err("notes")}
                    </label>
                  </div>
                </fieldset>
              )}

              {step === 3 && (
                <div className={s.fieldset}>
                  <h2 className={`${s.legend} display`}>Check your enquiry</h2>
                  <dl className={s.review}>
                    {[
                      { k: "Ritual", v: ritual, to: 0 },
                      { k: "Branch", v: branch?.name, to: 1 },
                      { k: "When", v: form.date && form.time ? `${fmtDate(form.date)}, ${fmtTime(form.time)}` : "", to: 1 },
                      { k: "Guests", v: form.guests === 1 ? "Just me" : "Two of us", to: 2 },
                      { k: "Name", v: form.name, to: 2 },
                      { k: "Mobile", v: form.phone, to: 2 },
                      { k: "Email", v: form.email || "Not given", to: 2 },
                      { k: "Notes", v: form.notes || "None", to: 2 },
                    ].map((r) => (
                      <div key={r.k} className={s.reviewRow}>
                        <dt className="ui-sm">{r.k}</dt>
                        <dd className="body-copy">{r.v}</dd>
                        <button type="button" className={`${s.edit} ui-sm u-link`} onClick={() => setStep(r.to)}>
                          Edit<span className="sr-only"> {r.k}</span>
                        </button>
                      </div>
                    ))}
                  </dl>
                  <p className={`${s.hint} body-copy`}>
                    This sends an enquiry, not a confirmed booking. {brand.availability} We only use these details to respond
                    to this request.
                  </p>
                </div>
              )}

              {errors.form && (
                <p className={`${s.error} ui-sm`} role="alert">
                  {errors.form}
                </p>
              )}

              <div className={s.nav}>
                {step > 0 && (
                  <button type="button" className={`${s.back} ui u-link`} onClick={() => setStep((x) => x - 1)}>
                    Back
                  </button>
                )}
                <button type="submit" className="pill" disabled={sending}>
                  {step < STEPS.length - 1 ? "Continue" : sending ? "Sending…" : "Send enquiry"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
