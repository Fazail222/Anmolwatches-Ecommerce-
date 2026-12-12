import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, CheckCheck, MapPin, PackageCheck, RefreshCw, ShoppingBag, Truck, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const POLL_INTERVAL_MS = 15000;

const formatRelativeTime = (iso) => {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-PK", { month: "short", day: "numeric" });
};

const ICON_BY_TYPE = {
  order_placed: ShoppingBag,
  order_tracking: Truck,
  order_status: PackageCheck,
  order_payment: PackageCheck,
  order_cancelled: X,
};

export const NotificationBell = ({ role = "customer", buttonClassName = "" }) => {
  const navigate = useNavigate();
  const { info } = useToast();
  const reduceMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const wrapperRef = useRef(null);
  const hasLoadedOnceRef = useRef(false);
  const prevUnreadRef = useRef(0);
  const latestSeenIdRef = useRef(null);

  const isAdmin = role === "admin";

  const fetchNotifications = useCallback(
    async ({ silent = true } = {}) => {
      if (!silent) setLoading(true);
      try {
        const res = isAdmin
          ? await api.getAdminNotifications(25)
          : await api.getCustomerNotifications(20);
        const list = res.data?.notifications || [];
        const unread = Number(res.data?.unreadCount || 0);

        if (
          hasLoadedOnceRef.current &&
          unread > prevUnreadRef.current &&
          list[0] &&
          list[0]._id !== latestSeenIdRef.current &&
          !list[0].isRead
        ) {
          info(list[0].message, { title: list[0].title, duration: 5000 });
        }

        hasLoadedOnceRef.current = true;
        prevUnreadRef.current = unread;
        latestSeenIdRef.current = list[0]?._id || null;
        setNotifications(list);
        setUnreadCount(unread);
      } catch {
        // Ignore transient background poll errors
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [info, isAdmin]
  );

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      fetchNotifications({ silent: true });
    }, 0);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const onRefreshEvent = () => fetchNotifications({ silent: true });
    const onFocus = () => fetchNotifications({ silent: true });

    window.addEventListener("anmol:notifications-refresh", onRefreshEvent);
    window.addEventListener("focus", onFocus);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener("anmol:notifications-refresh", onRefreshEvent);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleOpenToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      fetchNotifications({ silent: true });
    }
  };

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => {
        const next = Math.max(0, c - 1);
        prevUnreadRef.current = next;
        return next;
      });
      try {
        if (isAdmin) {
          await api.markAdminNotificationRead(item._id);
        } else {
          await api.markCustomerNotificationRead(item._id);
        }
      } catch {
        // Non-blocking
      }
    }
    setOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    prevUnreadRef.current = 0;
    try {
      if (isAdmin) {
        await api.markAllAdminNotificationsRead();
      } else {
        await api.markAllCustomerNotificationsRead();
      }
    } catch {
      fetchNotifications({ silent: true });
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={handleOpenToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        className={
          buttonClassName ||
          "relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-charcoal/70 text-mist transition hover:border-[#00d492]/40 hover:text-[#00d492] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00d492]/70"
        }
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00d492] px-1 font-mono text-[10px] font-bold text-neutral-950 ring-2 ring-obsidian">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-x-3 top-16 z-[80] overflow-hidden rounded-2xl border border-white/15 bg-charcoal/98 shadow-2xl shadow-black/75 backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2.5 sm:w-[24rem]"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-ivory uppercase">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#00d492]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00d492]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/10"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fetchNotifications({ silent: false })}
                  aria-label="Refresh notifications"
                  className="rounded-lg p-1.5 text-mist transition hover:bg-white/5 hover:text-ivory"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            <div className="max-h-[24rem] overflow-y-auto divide-y divide-white/8">
              {notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell className="mx-auto h-7 w-7 text-mist/40" />
                  <p className="mt-2 text-xs font-medium text-mist">
                    {isAdmin
                      ? "No order notifications yet. New orders will appear here immediately."
                      : "No notifications yet. Order confirmations and updates will appear here."}
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const Icon = ICON_BY_TYPE[item.type] || ShoppingBag;
                  const d = item.details || {};
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-white/5 ${
                        item.isRead ? "opacity-80" : "bg-[#00d492]/[0.05]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                          item.isRead
                            ? "border-white/10 bg-white/5 text-mist"
                            : "border-[#00d492]/40 bg-[#00d492]/15 text-[#00d492]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-ivory">{item.title}</p>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="font-mono text-[10px] text-mist/70">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                            {!item.isRead && (
                              <span
                                aria-label="Unread"
                                className="h-2 w-2 rounded-full bg-[#00d492]"
                              />
                            )}
                          </div>
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-mist">{item.message}</p>

                        {(d.total > 0 || d.itemsSummary || d.city || d.trackingNumber) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-mist">
                            {d.total > 0 && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5 text-emerald-300">
                                PKR {Number(d.total).toLocaleString()}
                              </span>
                            )}
                            {d.paymentMethod && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase">
                                {d.paymentMethod}
                              </span>
                            )}
                            {isAdmin && d.customerPhone && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5">
                                {d.customerPhone}
                              </span>
                            )}
                            {d.city && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-white/5 px-1.5 py-0.5">
                                <MapPin className="h-2.5 w-2.5" />
                                {d.city}
                              </span>
                            )}
                            {d.trackingNumber && (
                              <span className="rounded bg-white/5 px-1.5 py-0.5 text-ivory">
                                Track: {d.trackingNumber}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
