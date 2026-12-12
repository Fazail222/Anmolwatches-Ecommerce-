import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { CrosshairDivider, ScrollReveal } from "../../components/ui/ScrollPrimitives.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";

// Support hours in Pakistan time. Days: 0 = Sunday … 6 = Saturday.
const HOURS = { days: [1, 2, 3, 4, 5, 6], open: 10, close: 20, tz: "Asia/Karachi" };

const CONCIERGE_TOPICS = [
  "Order Status & Tracking",
  "Wrist Size & Strap Advice",
  "Manual Payment Verification",
  "Warranty & Returns",
];

const getPktNow = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: HOURS.tz,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day: dayIndex, hour: Number(get("hour")), minute: Number(get("minute")) };
};

const getSupportStatus = () => {
  const { day, hour } = getPktNow();
  const isOpenDay = HOURS.days.includes(day);
  if (isOpenDay && hour >= HOURS.open && hour < HOURS.close) {
    const left = HOURS.close - hour;
    return {
      open: true,
      text: left <= 1 ? "Online now — closing within the hour" : "Online now until 8:00 PM PKT",
    };
  }
  const beforeOpenToday = isOpenDay && hour < HOURS.open;
  const nextIsMonday = day === 6 || day === 0;
  return {
    open: false,
    text: beforeOpenToday
      ? "Offline — back today at 10:00 AM PKT"
      : nextIsMonday
        ? "Offline — back Monday at 10:00 AM PKT"
        : "Offline — back tomorrow at 10:00 AM PKT",
  };
};

const useSupportStatus = () => {
  const [status, setStatus] = useState(getSupportStatus);
  useEffect(() => {
    const id = setInterval(() => setStatus(getSupportStatus()), 60_000);
    return () => clearInterval(id);
  }, []);
  return status;
};

const CopyButton = ({ value, label }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard blocked: value stays visible and selectable. */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      className="rounded-full border border-white/12 p-2 text-mist transition-colors hover:border-emerald-400/50 hover:text-emerald-300"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-300" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
    </button>
  );
};

const ChannelRow = ({ icon: Icon, label, value, href, copyable }) => (
  <li className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/10 text-emerald-300">
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </span>
    <div className="min-w-0 flex-1">
      <p className="font-mono text-[10px] tracking-[0.18em] text-mist uppercase">{label}</p>
      {href ? (
        <a
          href={href}
          className="mt-0.5 block truncate text-base font-medium text-ivory underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
        >
          {value}
        </a>
      ) : (
        <p className="mt-0.5 text-base font-medium text-ivory">{value}</p>
      )}
    </div>
    {copyable && value && <CopyButton value={value} label={label.toLowerCase()} />}
  </li>
);

export const ContactPage = () => {
  const { settings } = useSettings();
  const status = useSupportStatus();

  const [topic, setTopic] = useState(CONCIERGE_TOPICS[0]);
  const [orderRef, setOrderRef] = useState("");
  const [note, setNote] = useState("");
  const [copiedMsg, setCopiedMsg] = useState(false);

  const phone = settings.contactPhone;
  const email = settings.contactEmail;
  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined;

  const composedMessage = [
    `Assalam-o-Alaikum ${settings.storeName || "Anmol Watches"},`,
    `Topic: ${topic}`,
    orderRef.trim() ? `Order / Model Ref: ${orderRef.trim()}` : null,
    note.trim() ? `Details: ${note.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(composedMessage);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const policies = [
    { icon: Truck, title: "Nationwide Shipping", body: settings.shippingPolicySummary, to: "/policies/shipping" },
    { icon: RotateCcw, title: "7-Day Returns", body: settings.returnPolicySummary, to: "/policies/returns" },
    { icon: ShieldCheck, title: "Movement Warranty", body: settings.warrantySummary, to: "/faq" },
  ].filter((p) => p.body);

  return (
    <PageTransition className="overflow-x-clip">
      {/* Header */}
      <section className="arch-grid border-b border-white/10 bg-[#050505] pt-14 pb-12 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-start gap-4">
            <p
              role="status"
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] ${
                status.open
                  ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                  : "border-white/15 bg-white/[0.03] text-mist"
              }`}
            >
              <span className="relative flex h-2 w-2" aria-hidden>
                {status.open && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    status.open ? "bg-emerald-400" : "bg-mist/60"
                  }`}
                />
              </span>
              {status.text}
            </p>
          </div>

          <h1 className="mt-5 max-w-[14ch] font-display text-[2.75rem] leading-[0.92] font-bold tracking-tight text-white uppercase sm:text-6xl lg:text-7xl">
            Direct Horology Concierge
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist sm:text-lg">
            Ask about an active order, wrist sizing, or manual payment confirmation. WhatsApp is our
            fastest channel—every inquiry reaches our inspection desk directly.
          </p>

          <CrosshairDivider
            leftLabel="01 CONCIERGE"
            rightLabel="MON–SAT • 10AM–8PM PKT"
            className="mt-10 px-0!"
          />
        </div>
      </section>

      {/* Main Grid */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Direct Channels + Interactive Concierge Composer */}
          <div className="space-y-6 lg:col-span-7">
            <ScrollReveal variant="fadeUp" className="glass-panel rounded-3xl p-7 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-emerald-300 uppercase">
                    01 / Direct Lines
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-white uppercase">
                    Reach Our Desk
                  </h2>
                </div>
                <Clock className="h-5 w-5 text-mist" />
              </div>

              <ul className="mt-6 divide-y divide-white/8">
                {phone && <ChannelRow icon={Phone} label="Phone & WhatsApp" value={phone} href={telHref} copyable />}
                {email && <ChannelRow icon={Mail} label="Email" value={email} href={`mailto:${email}`} copyable />}
                <ChannelRow
                  icon={MapPin}
                  label="Nationwide Dispatch"
                  value="Tracked courier & Cash on Delivery across Pakistan"
                />
              </ul>
            </ScrollReveal>

            <ScrollReveal variant="fadeUp" delay={0.08} className="glass-panel rounded-3xl p-7 sm:p-8">
              <p className="font-mono text-[10px] tracking-[0.22em] text-emerald-300 uppercase">
                02 / Quick Message Builder
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-white uppercase">
                Compose Concierge Inquiry
              </h2>
              <p className="mt-1.5 text-xs text-mist">
                Select a topic and launch WhatsApp with your details pre-filled.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {CONCIERGE_TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`rounded-full px-3.5 py-2 font-mono text-[11px] font-semibold uppercase transition ${
                      topic === item
                        ? "bg-white text-neutral-950"
                        : "border border-white/15 bg-white/[0.03] text-mist hover:border-white/40 hover:text-white"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-ref" className="font-mono text-[10px] tracking-widest text-mist uppercase">
                    Order # or Watch Model (Optional)
                  </label>
                  <input
                    id="contact-ref"
                    type="text"
                    value={orderRef}
                    onChange={(e) => setOrderRef(e.target.value)}
                    placeholder="e.g. WS-2026-XXXXXX"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-obsidian/80 px-3.5 py-2.5 text-sm text-ivory placeholder:text-mist/50 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-note" className="font-mono text-[10px] tracking-widest text-mist uppercase">
                    Wrist Size / Question
                  </label>
                  <input
                    id="contact-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. 7-inch wrist, gift box..."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-obsidian/80 px-3.5 py-2.5 text-sm text-ivory placeholder:text-mist/50 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <WhatsAppButton
                  label="Send on WhatsApp"
                  text={composedMessage}
                  className="flex-1 rounded-full px-6 py-3"
                />
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-3 font-mono text-xs font-semibold text-ivory uppercase transition hover:border-white"
                >
                  {copiedMsg ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedMsg ? "Copied" : "Copy Text"}
                </button>
              </div>
            </ScrollReveal>
          </div>

          {/* Right: Stark White Editorial Summary Card (Avera signature) */}
          <div className="space-y-6 lg:col-span-5">
            <ScrollReveal variant="clipReveal">
              <div className="border border-white bg-white p-7 text-neutral-950 sm:p-9">
                <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
                  03 / Policy Snapshot
                </p>
                <h2 className="mt-2 font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
                  Before You Ask
                </h2>

                <div className="mt-6 space-y-6 divide-y divide-neutral-900/10">
                  {policies.map((p) => {
                    const Icon = p.icon;
                    return (
                      <div key={p.title} className="pt-5 first:pt-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-emerald-700" aria-hidden />
                            <h3 className="font-display text-xl font-bold uppercase">{p.title}</h3>
                          </div>
                          <Link
                            to={p.to}
                            className="font-mono text-[10px] font-semibold tracking-wider text-neutral-500 uppercase underline underline-offset-4 hover:text-neutral-950"
                          >
                            Read
                          </Link>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{p.body}</p>
                      </div>
                    );
                  })}
                </div>

                <Link
                  to="/faq"
                  className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-white uppercase transition hover:bg-neutral-800"
                >
                  Browse Full FAQ <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fadeUp" delay={0.12} className="glass-panel rounded-3xl p-6">
              <p className="font-mono text-[10px] tracking-[0.22em] text-mist uppercase">
                Support Window
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-white uppercase">
                Monday – Saturday • 10:00 AM – 8:00 PM PKT
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-mist">
                Messages received outside working hours are answered first thing the next working
                morning.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </PageTransition>
  );
};
