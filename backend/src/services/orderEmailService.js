/*
import { Resend } from "resend";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

let resendClient = null;

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing in .env");
  }
  if (!resendClient) {
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return resendClient;
}

async function sendWithResend({ to, subject, html, text, replyTo }) {
  if (!to) return null;

  const resend = getResend();
  const from = process.env.EMAIL_FROM || "Anmol Watches <onboarding@resend.dev>";

  const { data, error } = await resend.emails.send({
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
  });

  if (error) {
    throw new Error(error.message || "Resend failed to send email");
  }

  return data;
}

function extractOrderMeta(order, authCustomer = null) {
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

const formatAddress = (src) => {
  if (typeof src === "string") return src.trim();
  return [
    src.line1, src.addressLine1, src.addressLine, src.street, src.address,
    src.fullAddress, src.line2, src.addressLine2, src.area,
    src.city, src.province, src.state, src.postalCode, src.zip,
  ]
    .filter((v) => typeof v === "string" && v.trim())
    .join(", ");
};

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
    paymentMethod: order.paymentMethod || "COD",
    paymentStatus: order.paymentStatus || "unpaid",
    orderStatus: order.orderStatus || "pending",
    total: Number(order.total ?? 0),
    items: Array.isArray(order.items) ? order.items : [],
    tracking: order.tracking || {},
  };
}

/* ------------------------------------------------------------------ */
/* 1. Store Owner Alert: New Order Placed                             */
/* ------------------------------------------------------------------ */
/*
export async function sendNewOrderNotification(order, authCustomer = null) {
  const ownerEmail = process.env.STORE_OWNER_EMAIL;
  if (!ownerEmail) return null;

  const meta = extractOrderMeta(order, authCustomer);

  const itemsHtml = meta.items
    .map((item) => {
      const name = escapeHtml(item.name || item.title || "Watch");
      const qty = Number(item.quantity || 1);
      const price = Number(item.price || 0);
      const lineTotal = Number(item.subtotal ?? qty * price);
      return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${name}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${qty}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(meta.currency)} ${lineTotal.toLocaleString()}</td>
        </tr>
      `;
    })
    .join("");

  const itemsText = meta.items
    .map((item) => `- ${item.name || item.title || "Watch"} x${item.quantity || 1}`)
    .join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;color:#111827;">
      <div style="background:#111115;color:#f5f2eb;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c9a962;">New Order Alert</p>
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
            <tr style="background:#f9fafb;">
              <th style="text-align:left;padding:10px 8px;border-bottom:2px solid #d1d5db;">Item</th>
              <th style="text-align:center;padding:10px 8px;border-bottom:2px solid #d1d5db;">Qty</th>
              <th style="text-align:right;padding:10px 8px;border-bottom:2px solid #d1d5db;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <p style="text-align:right;font-size:17px;margin:18px 0 0;">
          Total: <strong>${escapeHtml(meta.currency)} ${meta.total.toLocaleString()}</strong>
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

  return sendWithResend({
    to: ownerEmail,
    replyTo: meta.customerEmail || undefined,
    subject: `New Order #${meta.orderRef} — ${meta.customerName} (${meta.currency} ${meta.total.toLocaleString()})`,
    html,
    text,
  });
}

/* ------------------------------------------------------------------ */
/* 2. Customer Update: Order Status / Tracking Changed                */
/* ------------------------------------------------------------------ */
/*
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

export async function sendOrderStatusUpdateEmail(order, { note = "" } = {}) {
  const meta = extractOrderMeta(order);
  if (!meta.customerEmail) return null;

  const statusKey = String(meta.orderStatus).toLowerCase();
  const copy = STATUS_COPY[statusKey] || {
    heading: `Order Status Updated: ${meta.orderStatus}`,
    message: `Your order status has been updated to "${meta.orderStatus}".`,
  };

  const courier = meta.tracking?.courier || order.courier || "";
  const trackingNumber = meta.tracking?.trackingNumber || order.trackingNumber || "";
  const trackingUrl = meta.tracking?.trackingUrl || order.trackingUrl || "";

  const trackingHtml =
    courier || trackingNumber
      ? `
        <div style="margin:18px 0;padding:14px 16px;background:#f9fafb;border-left:3px solid #c9a962;border-radius:6px;font-size:14px;line-height:1.7;">
          <strong>Shipment Tracking Details</strong><br/>
          ${courier ? `Courier: ${escapeHtml(courier)}<br/>` : ""}
          ${trackingNumber ? `Tracking #: <strong>${escapeHtml(trackingNumber)}</strong><br/>` : ""}
          ${trackingUrl ? `Track Parcel: <a href="${escapeHtml(trackingUrl)}" style="color:#9a7b32;">${escapeHtml(trackingUrl)}</a>` : ""}
        </div>
      `
      : "";

  const noteHtml = note
    ? `<p style="margin:14px 0;padding:12px 14px;background:#fefce8;border-radius:6px;font-size:13px;color:#713f12;"><strong>Note from our team:</strong> ${escapeHtml(note)}</p>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;color:#111827;">
      <div style="background:#111115;color:#f5f2eb;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c9a962;">Anmol Watches — Order Update</p>
        <h2 style="margin:6px 0 0;font-size:21px;">${escapeHtml(copy.heading)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.7;">
        <p style="margin-top:0;">Hi ${escapeHtml(meta.customerName)},</p>
        <p>${escapeHtml(copy.message)}</p>

        <p style="margin:16px 0;">
          <strong>Order Number:</strong> #${escapeHtml(meta.orderRef)}<br/>
          <strong>Current Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#9a7b32;">${escapeHtml(meta.orderStatus)}</span><br/>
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
    `Status: ${meta.orderStatus.toUpperCase()}`,
    `Total: ${meta.currency} ${meta.total.toLocaleString()}`,
    trackingNumber ? `Tracking #: ${trackingNumber}${courier ? ` (${courier})` : ""}` : "",
    note ? `Note: ${note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return sendWithResend({
    to: meta.customerEmail,
    replyTo: process.env.STORE_OWNER_EMAIL || undefined,
    subject: `${copy.heading} — Order #${meta.orderRef}`,
    html,
    text,
  });
}
  */

import sgMail from "@sendgrid/mail";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

let isInitialized = false;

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

  const mailer = getMailer();
  const fromEmail = process.env.SENDGRID_FROM_EMAIL || process.env.STORE_OWNER_EMAIL;
  const fromName = process.env.SENDGRID_FROM_NAME || "Anmol Watches";

  if (!fromEmail) {
    throw new Error("SENDGRID_FROM_EMAIL is missing in .env");
  }

  const [response] = await mailer.send({
    to,
    from: {
      email: fromEmail,
      name: fromName,
    },
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
  });

  return response;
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

function extractOrderMeta(order, authCustomer = null) {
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
    paymentMethod: order.paymentMethod || "COD",
    paymentStatus: order.paymentStatus || "unpaid",
    orderStatus: order.orderStatus || "pending",
    total: Number(order.total ?? 0),
    items: Array.isArray(order.items) ? order.items : [],
    tracking: order.tracking || {},
  };
}

/* ------------------------------------------------------------------ */
/* 1. Store Owner Alert: New Order Placed                             */
/* ------------------------------------------------------------------ */

export async function sendNewOrderNotification(order, authCustomer = null) {
  const ownerEmail = process.env.STORE_OWNER_EMAIL;
  if (!ownerEmail) return null;

  const meta = extractOrderMeta(order, authCustomer);

  const itemsHtml = meta.items
    .map((item) => {
      const name = escapeHtml(item.name || item.title || "Watch");
      const qty = Number(item.quantity || 1);
      const price = Number(item.price ?? item.unitPrice ?? 0);
      const lineTotal = Number(item.lineTotal ?? item.subtotal ?? qty * price);
      return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${name}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${qty}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(meta.currency)} ${lineTotal.toLocaleString()}</td>
        </tr>
      `;
    })
    .join("");

  const itemsText = meta.items
    .map((item) => `- ${item.name || item.title || "Watch"} x${item.quantity || 1}`)
    .join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #00d492;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#111111;color:#ffffff;padding:20px 24px;border-bottom:2px solid #00d492;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#00d492;font-weight:700;">Anmol Watches &bull; New Order Alert</p>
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
            <tr style="background:#111111;color:#00d492;">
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
/* 2. Customer Update: Order Status / Tracking Changed                */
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

export async function sendOrderStatusUpdateEmail(order, { note = "" } = {}) {
  const meta = extractOrderMeta(order);
  if (!meta.customerEmail) return null;

  const statusKey = String(meta.orderStatus).toLowerCase();
  const copy = STATUS_COPY[statusKey] || {
    heading: `Order Status Updated: ${meta.orderStatus}`,
    message: `Your order status has been updated to "${meta.orderStatus}".`,
  };

  const courier = meta.tracking?.courier || order.courier || "";
  const trackingNumber = meta.tracking?.trackingNumber || order.trackingNumber || "";
  const trackingUrl = meta.tracking?.trackingUrl || order.trackingUrl || "";

  const trackingHtml =
    courier || trackingNumber
      ? `
        <div style="margin:18px 0;padding:14px 16px;background:#ecfdf5;border-left:4px solid #00d492;border-radius:6px;font-size:14px;line-height:1.7;color:#065f46;">
          <strong>Shipment Tracking Details</strong><br/>
          ${courier ? `Courier: ${escapeHtml(courier)}<br/>` : ""}
          ${trackingNumber ? `Tracking #: <strong>${escapeHtml(trackingNumber)}</strong><br/>` : ""}
          ${trackingUrl ? `Track Parcel: <a href="${escapeHtml(trackingUrl)}" style="color:#047857;font-weight:700;">${escapeHtml(trackingUrl)}</a>` : ""}
        </div>
      `
      : "";

  const noteHtml = note
    ? `<p style="margin:14px 0;padding:12px 14px;background:#f3f4f6;border-radius:6px;font-size:13px;color:#374151;"><strong>Note from our team:</strong> ${escapeHtml(note)}</p>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #00d492;border-radius:12px;overflow:hidden;color:#111827;">
      <div style="background:#111111;color:#ffffff;padding:20px 24px;border-bottom:2px solid #00d492;">
        <p style="margin:0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#00d492;font-weight:700;">Anmol Watches &bull; Order Update</p>
        <h2 style="margin:6px 0 0;font-size:21px;">${escapeHtml(copy.heading)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.7;">
        <p style="margin-top:0;">Hi ${escapeHtml(meta.customerName)},</p>
        <p>${escapeHtml(copy.message)}</p>

        <p style="margin:16px 0;">
          <strong>Order Number:</strong> #${escapeHtml(meta.orderRef)}<br/>
          <strong>Current Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#059669;">${escapeHtml(meta.orderStatus)}</span><br/>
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
    `Status: ${meta.orderStatus.toUpperCase()}`,
    `Total: ${meta.currency} ${meta.total.toLocaleString()}`,
    trackingNumber ? `Tracking #: ${trackingNumber}${courier ? ` (${courier})` : ""}` : "",
    note ? `Note: ${note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return sendWithSendGrid({
    to: meta.customerEmail,
    replyTo: process.env.STORE_OWNER_EMAIL || undefined,
    subject: `${copy.heading} — Order #${meta.orderRef}`,
    html,
    text,
  });
}