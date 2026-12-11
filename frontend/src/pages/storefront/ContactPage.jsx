import { useEffect, useState } from "react";
import { Check, Copy, Mail, MapPin, Phone, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";

// Support hours in Pakistan time. Days: 0 = Sunday … 6 = Saturday.
const HOURS = { days: [1, 2, 3, 4, 5, 6], open: 10, close: 20, tz: "Asia/Karachi" };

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
      text: left <= 1 ? "Online now — closing within the hour" : `Online now until 8:00 PM PKT`,
    };
  }
  const beforeOpenToday = isOpenDay && hour < HOURS.open;
  const nextIsMonday = day === 6 || day === 0; // Saturday evening or Sunday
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
      /* Clipboard blocked: the value stays visible and selectable. */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      className="rounded-full p-2 text-mist transition-colors hover:bg-white/5 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      {copied ? <Check className="h-4 w-4 text-gold" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
    </button>
  );
};

const ChannelRow = ({ icon: Icon, label, value, href, copyable }) => (
  <li className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/30 text-gold">
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs text-mist">{label}</p>
      {href ? (
        <a
          href={href}
          className="mt-0.5 block truncate text-base text-ivory underline-offset-4 transition-colors hover:text-gold-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {value}
        </a>
      ) : (
        <p className="mt-0.5 text-base text-ivory">{value}</p>
      )}
    </div>
    {copyable && value && <CopyButton value={value} label={label.toLowerCase()} />}
  </li>
);

const PolicyBlock = ({ icon: Icon, title, body }) => (
  <div className="flex gap-4">
    <Icon className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden />
    <div>
      <h3 className="font-serif text-lg font-semibold text-ivory">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-mist">{body}</p>
    </div>
  </div>
);

export const ContactPage = () => {
  const { settings } = useSettings();
  const status = useSupportStatus();

  const phone = settings.contactPhone;
  const email = settings.contactEmail;
  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined;

  const policies = [
    { icon: Truck, title: "Shipping", body: settings.shippingPolicySummary },
    { icon: RotateCcw, title: "Returns", body: settings.returnPolicySummary },
    { icon: ShieldCheck, title: "Warranty", body: settings.warrantySummary },
  ].filter((p) => p.body);

  return (
    <PageTransition className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="font-serif text-4xl font-semibold leading-tight text-ivory sm:text-5xl">
          Talk to the {settings.storeName} team
        </h1>
        <p className="mt-4 text-base leading-relaxed text-mist">
          Ask about an order, strap sizing, or a payment you’ve sent for verification. WhatsApp is the
          fastest way to reach us.
        </p>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section aria-labelledby="channels-heading" className="glass-panel rounded-3xl p-7 sm:p-8 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="channels-heading" className="font-serif text-2xl font-semibold text-ivory">
              Reach us
            </h2>
            <p
              role="status"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
                status.open ? "border-emerald-400/30 text-emerald-300" : "border-white/10 text-mist"
              }`}
            >
              <span className="relative flex h-2 w-2" aria-hidden>
                {status.open && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${status.open ? "bg-emerald-400" : "bg-mist/60"}`} />
              </span>
              {status.text}
            </p>
          </div>

          <div className="mt-6">
            <WhatsAppButton label="Message us on WhatsApp" className="w-full" />
            <p className="mt-2 text-center text-xs text-mist">
              Include your order number so we can help right away.
            </p>
          </div>

          <ul className="mt-8 divide-y divide-white/5">
            {phone && <ChannelRow icon={Phone} label="Phone" value={phone} href={telHref} copyable />}
            {email && <ChannelRow icon={Mail} label="Email" value={email} href={`mailto:${email}`} copyable />}
            <ChannelRow icon={MapPin} label="Delivery" value="Courier delivery to every city in Pakistan" />
          </ul>

          <p className="mt-6 border-t border-white/5 pt-5 text-sm text-mist">
            Support hours: Monday to Saturday, 10:00 AM to 8:00 PM PKT. Messages sent outside these hours are
            answered the next working morning.
          </p>
        </section>

        {policies.length > 0 && (
          <section aria-labelledby="policies-heading" className="glass-panel rounded-3xl p-7 sm:p-8 lg:col-span-2">
            <h2 id="policies-heading" className="font-serif text-2xl font-semibold text-ivory">
              Before you ask
            </h2>
            <div className="mt-6 space-y-6">
              {policies.map((p) => (
                <PolicyBlock key={p.title} {...p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
};