import sgMail from "@sendgrid/mail";
import { Customer } from "../models/Customer.js";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (ch) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]
  );

let isInitialized = false;
let customSender = null;

/**
 * Allows tests to stub email delivery without hitting the SendGrid network API.
 */
export function setEmailSenderForTest(fn) {
  customSender = fn;
}

function getMailer() {
  if (!process.env.SENDGRID_API_KEY) {
    throw new Error("SENDGRID_API_KEY is missing in .env");
  }
  if (!isInitialized) {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    isInitialized = true;
  }
  return sgMail;
}

async function sendWithSendGrid({ to, subject, html, text, replyTo }) {
  if (!to) return null;

  const fromEmail =
    process.env.SENDGRID_FROM_EMAIL ||
    process.env.EMAIL_FROM ||
    process.env.STORE_OWNER_EMAIL;
  const fromName = process.env.SENDGRID_FROM_NAME || "Anmol Watches";

  const payload = {
    to,
    from: {
      email: fromEmail || "noreply@anmolwatches.pk",
      name: fromName,
    },
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
  };

  if (customSender) {
    return customSender(payload);
  }

  if (process.env.NODE_ENV === "test") {
    return { skipped: true, reason: "test_environment", to, subject };
  }

  if (!fromEmail) {
    throw new Error("SENDGRID_FROM_EMAIL or STORE_OWNER_EMAIL is missing in .env");
  }

  const mailer = getMailer();
  try {
    const [response] = await mailer.send(payload);
    console.log(
      `[SendGrid] Email queued (${response?.statusCode || 202}) -> to=${to} | subject="${subject}"`
    );
    return response;
  } catch (err) {
    const sgMsg = err?.response?.body?.errors?.[0]?.message;
    throw new Error(sgMsg || err.message || "SendGrid failed to send email");
  }
}

const formatAddress = (src) => {
  if (!src) return "";
  if (typeof src === "string") return src.trim();
  return [
    src.line1,
    src.addressLine1,
    src.addressLine,
    src.street,
    src.address,
    src.fullAddress,
    src.line2,
    src.addressLine2,
    src.area,
    src.city,
    src.province,
    src.state,
    src.postalCode,
    src.zip,
  ]
    .filter((v) => typeof v === "string" && v.trim())
    .join(", ");
};

export function extractOrderMeta(order, authCustomer = null) {
  const shipping = order.shippingAddress || order.address || {};
  const customerObj = order.customer || {};

  const customerName =
    customerObj.fullName ||
    shipping.fullName ||
    shipping.name ||
    order.customerName ||
    authCustomer?.fullName ||
    authCustomer?.name ||
    "Customer";

  const customerPhone =
    customerObj.phone ||
    shipping.phone ||
    order.phone ||
    authCustomer?.phone ||
    "N/A";

  const customerEmail =
    customerObj.email ||
    shipping.email ||
    order.email ||
    authCustomer?.email ||
    "";

  const fullAddress =
    [
      order.shippingAddress,
      order.customer?.shippingAddress,
      order.customer?.address,
      order.customer,
      order.address,
      order.shipping,
    ]
      .filter(Boolean)
      .map(formatAddress)
      .find(Boolean) || "N/A";

  return {
    orderRef: order.orderNumber || String(order._id || "NEW"),
    currency: order.currency || "PKR",
    customerName,
    customerPhone,
    customerEmail,
    fullAddress,
    paymentMethod: order.paymentMethod || "cod",
    paymentStatus: order.paymentStatus || "unpaid",
    orderStatus: order.orderStatus || "pending",
    subtotal: Number(order.subtotal ?? 0),
    shippingFee: Number(order.shippingFee ?? 0),
    total: Number(order.total ?? 0),
    items: Array.isArray(order.items) ? order.items : [],
    tracking: order.tracking || {},
  };
}

async function resolveCustomerEmail(order, metaEmail) {
  if (metaEmail) return metaEmail;
  const custId = order?.customerId?._id || order?.customerId;
  if (!custId) return "";
  try {
    const cust = await Customer.findById(custId).select("email").lean();
    return cust?.email || "";
  } catch {
    return "";
  }
}

const buildItemsRowsHtml = (items, currency) =>
  items
    .map((item) => {
      const name = escapeHtml(item.name || item.title || "Watch");
      const qty = Number(item.quantity || 1);
      const price = Number(item.unitPrice ?? item.price ?? 0);
      const lineTotal = Number(item.lineTotal ?? item.subtotal ?? qty * price);
      return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${name}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${qty}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(currency)} ${lineTotal.toLocaleString()}</td>
        </tr>
      `;
    })
    .join("");

/* ------------------------------------------------------------------ */
/* 1. Store Owner Alert: New Order Placed                             */
/* ------------------------------------------------------------------ */

export async function sendNewOrderNotification(order, authCustomer = null) {
  const ownerEmail = process.env.STORE_OWNER_EMAIL || process.env.SENDGRID_FROM_EMAIL;
  if (!ownerEmail) return null;

  const meta = extractOrderMeta(order, authCustomer);
  const itemsHtml = buildItemsRowsHtml(meta.items, meta.currency);
  const itemsText = meta.items
    .map((item) => `- ${item.name || item.title || "Watch"} x${item.quantity || 1}`)
    .join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #10b981;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#0a0a0a;color:#ffffff;padding:20px 24px;border-bottom:2px solid #10b981;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#34d399;font-weight:700;">Anmol Watches &bull; New Order Alert</p>
        <h2 style="margin:6px 0 0;font-size:22px;">Order #${escapeHtml(meta.orderRef)}</h2>
      </div>
      <div style="padding:24px;">
        <p style="margin-top:0;font-size:14px;line-height:1.7;">
          <strong>Customer:</strong> ${escapeHtml(meta.customerName)}<br/>
          <strong>Phone:</strong> ${escapeHtml(meta.customerPhone)}<br/>
          <strong>Email:</strong> ${escapeHtml(meta.customerEmail || "Not provided")}<br/>
          <strong>Address:</strong> ${escapeHtml(meta.fullAddress)}<br/>
          <strong>Payment:</strong> ${escapeHtml(meta.paymentMethod)} (${escapeHtml(meta.paymentStatus)})
        </p>

        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:16px;">
          <thead>
            <tr style="background:#0a0a0a;color:#34d399;">
              <th style="text-align:left;padding:10px 8px;">Item</th>
              <th style="text-align:center;padding:10px 8px;">Qty</th>
              <th style="text-align:right;padding:10px 8px;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <p style="text-align:right;font-size:17px;margin:18px 0 0;">
          Total: <strong style="color:#059669;">${escapeHtml(meta.currency)} ${meta.total.toLocaleString()}</strong>
        </p>
      </div>
    </div>
  `;

  const text = [
    `New Order #${meta.orderRef}`,
    `Customer: ${meta.customerName} (${meta.customerPhone})`,
    `Email: ${meta.customerEmail || "Not provided"}`,
    `Address: ${meta.fullAddress}`,
    `Payment: ${meta.paymentMethod} (${meta.paymentStatus})`,
    "",
    itemsText,
    "",
    `Total: ${meta.currency} ${meta.total.toLocaleString()}`,
  ].join("\n");

  return sendWithSendGrid({
    to: ownerEmail,
    replyTo: meta.customerEmail || undefined,
    subject: `New Order #${meta.orderRef} — ${meta.customerName} (${meta.currency} ${meta.total.toLocaleString()})`,
    html,
    text,
  });
}

/* ------------------------------------------------------------------ */
/* 2. Customer Confirmation: Order Placed                             */
/* ------------------------------------------------------------------ */

export async function sendCustomerOrderPlacedEmail(order, authCustomer = null) {
  const meta = extractOrderMeta(order, authCustomer);
  const toEmail = await resolveCustomerEmail(order, meta.customerEmail);
  if (!toEmail) return null;

  const itemsHtml = buildItemsRowsHtml(meta.items, meta.currency);
  const itemsText = meta.items
    .map((item) => `- ${item.name || item.title || "Watch"} x${item.quantity || 1}`)
    .join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #10b981;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#0a0a0a;color:#ffffff;padding:20px 24px;border-bottom:2px solid #10b981;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#34d399;font-weight:700;">Anmol Watches &bull; Order Received</p>
        <h2 style="margin:6px 0 0;font-size:21px;">Thank you for your order, ${escapeHtml(meta.customerName)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.7;">
        <p style="margin-top:0;">We have received your order <strong>#${escapeHtml(meta.orderRef)}</strong>. Our team will verify your details and keep you updated by email at every step.</p>
        <p style="margin:14px 0;">
          <strong>Delivery Address:</strong> ${escapeHtml(meta.fullAddress)}<br/>
          <strong>Payment Method:</strong> ${escapeHtml(meta.paymentMethod)} (${escapeHtml(meta.paymentStatus)})
        </p>

        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:16px;">
          <thead>
            <tr style="background:#0a0a0a;color:#34d399;">
              <th style="text-align:left;padding:10px 8px;">Item</th>
              <th style="text-align:center;padding:10px 8px;">Qty</th>
              <th style="text-align:right;padding:10px 8px;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <p style="text-align:right;font-size:17px;margin:18px 0 0;">
          Total: <strong style="color:#059669;">${escapeHtml(meta.currency)} ${meta.total.toLocaleString()}</strong>
        </p>
      </div>
    </div>
  `;

  const text = [
    `Hi ${meta.customerName},`,
    "",
    `Thank you for your order #${meta.orderRef} with Anmol Watches.`,
    `Delivery Address: ${meta.fullAddress}`,
    `Payment: ${meta.paymentMethod} (${meta.paymentStatus})`,
    "",
    itemsText,
    "",
    `Total: ${meta.currency} ${meta.total.toLocaleString()}`,
  ].join("\n");

  return sendWithSendGrid({
    to: toEmail,
    replyTo: process.env.STORE_OWNER_EMAIL || undefined,
    subject: `Order Received #${meta.orderRef} — Anmol Watches`,
    html,
    text,
  });
}

/* ------------------------------------------------------------------ */
/* 3. Customer Update: Status / Payment / Tracking Changed            */
/* ------------------------------------------------------------------ */

const STATUS_COPY = {
  confirmed: {
    heading: "Your Order is Confirmed",
    message: "We have verified your order details and queued your watch for inspection and packing.",
  },
  processing: {
    heading: "Your Order is Being Prepared",
    message: "Our team is currently inspecting and carefully packing your watch for dispatch.",
  },
  dispatched: {
    heading: "Your Order Has Been Shipped",
    message: "Your parcel has been handed over to our courier partner and is on its way to you.",
  },
  delivered: {
    heading: "Your Order Has Been Delivered",
    message: "Your order has been marked as delivered. Thank you for choosing Anmol Watches.",
  },
  cancelled: {
    heading: "Your Order Was Cancelled",
    message: "Your order has been cancelled. If you have questions or need help placing a new order, reply to this email.",
  },
  returned: {
    heading: "Order Return Updated",
    message: "Your order status has been updated to returned. Our support team will follow up if any action is needed.",
  },
};

const PAYMENT_COPY = {
  paid: {
    heading: "Payment Confirmed",
    message: "We have verified and marked your payment as paid.",
  },
  pending_verification: {
    heading: "Payment Verification In Progress",
    message: "Your payment is currently under review by our team.",
  },
  refunded: {
    heading: "Payment Refunded",
    message: "Your payment for this order has been marked as refunded.",
  },
  unpaid: {
    heading: "Payment Status Updated",
    message: "Your payment status has been updated to unpaid (Cash on Delivery).",
  },
};

export async function sendOrderStatusUpdateEmail(
  order,
  { note = "", updateType = "status" } = {}
) {
  const meta = extractOrderMeta(order);
  const toEmail = await resolveCustomerEmail(order, meta.customerEmail);
  if (!toEmail) return null;

  const statusKey = String(meta.orderStatus).toLowerCase();
  const paymentKey = String(meta.paymentStatus).toLowerCase();

  let copy;
  if (updateType === "payment") {
    copy = PAYMENT_COPY[paymentKey] || {
      heading: `Payment Status Updated: ${meta.paymentStatus}`,
      message: `Your order payment status has been updated to "${meta.paymentStatus}".`,
    };
  } else if (updateType === "tracking") {
    copy = {
      heading: "Shipment Tracking Updated",
      message: "Tracking details for your Anmol Watches order have been updated.",
    };
  } else {
    copy = STATUS_COPY[statusKey] || {
      heading: `Order Status Updated: ${meta.orderStatus}`,
      message: `Your order status has been updated to "${meta.orderStatus}".`,
    };
  }

  const carrier = meta.tracking?.carrier || meta.tracking?.courier || order.carrier || order.courier || "";
  const trackingNumber = meta.tracking?.trackingNumber || order.trackingNumber || "";
  const trackingUrl = meta.tracking?.url || meta.tracking?.trackingUrl || order.trackingUrl || "";

  const trackingHtml =
    carrier || trackingNumber || trackingUrl
      ? `
        <div style="margin:18px 0;padding:14px 16px;background:#ecfdf5;border-left:4px solid #10b981;border-radius:6px;font-size:14px;line-height:1.7;color:#065f46;">
          <strong>Shipment Tracking Details</strong><br/>
          ${carrier ? `Courier: ${escapeHtml(carrier)}<br/>` : ""}
          ${trackingNumber ? `Tracking #: <strong>${escapeHtml(trackingNumber)}</strong><br/>` : ""}
          ${trackingUrl ? `Track Parcel: <a href="${escapeHtml(trackingUrl)}" style="color:#047857;font-weight:700;">${escapeHtml(trackingUrl)}</a>` : ""}
        </div>
      `
      : "";

  const noteHtml = note
    ? `<p style="margin:14px 0;padding:12px 14px;background:#f3f4f6;border-radius:6px;font-size:13px;color:#374151;"><strong>Note from our team:</strong> ${escapeHtml(note)}</p>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #10b981;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#0a0a0a;color:#ffffff;padding:20px 24px;border-bottom:2px solid #10b981;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#34d399;font-weight:700;">Anmol Watches &bull; Order Update</p>
        <h2 style="margin:6px 0 0;font-size:21px;">${escapeHtml(copy.heading)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.7;">
        <p style="margin-top:0;">Hi ${escapeHtml(meta.customerName)},</p>
        <p>${escapeHtml(copy.message)}</p>

        <p style="margin:16px 0;">
          <strong>Order Number:</strong> #${escapeHtml(meta.orderRef)}<br/>
          <strong>Order Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#059669;">${escapeHtml(meta.orderStatus)}</span><br/>
          <strong>Payment Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#111827;">${escapeHtml(meta.paymentStatus.replace(/_/g, " "))}</span><br/>
          <strong>Order Total:</strong> ${escapeHtml(meta.currency)} ${meta.total.toLocaleString()}
        </p>

        ${trackingHtml}
        ${noteHtml}

        <p style="margin-bottom:0;color:#6b7280;font-size:13px;">
          If you have any questions, simply reply to this email.
        </p>
      </div>
    </div>
  `;

  const text = [
    `Hi ${meta.customerName},`,
    "",
    copy.message,
    "",
    `Order #: ${meta.orderRef}`,
    `Order Status: ${meta.orderStatus.toUpperCase()}`,
    `Payment Status: ${meta.paymentStatus.toUpperCase()}`,
    `Total: ${meta.currency} ${meta.total.toLocaleString()}`,
    trackingNumber ? `Tracking #: ${trackingNumber}${carrier ? ` (${carrier})` : ""}` : "",
    trackingUrl ? `Track URL: ${trackingUrl}` : "",
    note ? `Note: ${note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return sendWithSendGrid({
    to: toEmail,
    replyTo: process.env.STORE_OWNER_EMAIL || undefined,
    subject: `${copy.heading} — Order #${meta.orderRef}`,
    html,
    text,
  });
}

export async function sendOrderPaymentUpdateEmail(order, { note = "" } = {}) {
  return sendOrderStatusUpdateEmail(order, { note, updateType: "payment" });
}

/* ------------------------------------------------------------------ */
/* 4. Customer OTP Emails (Password Reset & Account Verification)     */
/* ------------------------------------------------------------------ */

async function sendOtpEmail({
  to,
  name = "Customer",
  otp,
  badgeLabel,
  heading,
  introHtml,
  introText,
  disclaimerText,
  subject,
}) {
  if (!to || !otp) return null;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;border:1px solid #10b981;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#0a0a0a;color:#ffffff;padding:20px 24px;border-bottom:2px solid #10b981;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#34d399;font-weight:700;">${badgeLabel}</p>
        <h2 style="margin:6px 0 0;font-size:21px;">${escapeHtml(heading)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.7;">
        <p style="margin-top:0;">Hi ${escapeHtml(name)},</p>
        <p>${introHtml}</p>
        <div style="margin:22px 0;padding:18px;text-align:center;background:#ecfdf5;border:1px solid #10b981;border-radius:10px;font-family:monospace;font-size:30px;font-weight:700;letter-spacing:8px;color:#065f46;">
          ${escapeHtml(otp)}
        </div>
        <p style="margin-bottom:0;color:#6b7280;font-size:13px;">
          ${escapeHtml(disclaimerText)}
        </p>
      </div>
    </div>
  `;

  const text = [
    `Hi ${name},`,
    "",
    introText,
    "This code expires in 10 minutes.",
    "",
    disclaimerText,
  ].join("\n");

  return sendWithSendGrid({
    to,
    replyTo: process.env.STORE_OWNER_EMAIL || undefined,
    subject,
    html,
    text,
  });
}

export async function sendPasswordResetOtpEmail({ to, name = "Customer", otp }) {
  return sendOtpEmail({
    to,
    name,
    otp,
    badgeLabel: "Anmol Watches &bull; Security",
    heading: "Password Reset Verification Code",
    introHtml:
      "Use the 6-digit verification code below to reset your Anmol Watches account password. This code expires in <strong>10 minutes</strong>.",
    introText: `Your Anmol Watches password reset OTP is: ${otp}`,
    disclaimerText: "If you did not request a password reset, you can safely ignore this email.",
    subject: `${otp} is your Anmol Watches password reset code`,
  });
}

export async function sendRegistrationOtpEmail({ to, name = "Customer", otp }) {
  return sendOtpEmail({
    to,
    name,
    otp,
    badgeLabel: "Anmol Watches &bull; Account Verification",
    heading: "Verify Your Email Address",
    introHtml:
      "Use the 6-digit verification code below to verify your email and complete your Anmol Watches account registration. This code expires in <strong>10 minutes</strong>.",
    introText: `Your Anmol Watches account verification OTP is: ${otp}`,
    disclaimerText: "If you did not try to create an account, you can safely ignore this email.",
    subject: `${otp} is your Anmol Watches verification code`,
  });
}
