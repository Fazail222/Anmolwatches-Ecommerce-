import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  sendCustomerOrderPlacedEmail,
  sendNewOrderNotification,
  sendOrderPaymentUpdateEmail,
  sendOrderStatusUpdateEmail,
  setEmailSenderForTest,
} from "../../src/services/orderEmailService.js";
import { ALLOWED_STATUS_TRANSITIONS } from "../../src/services/orderService.js";
import { generateConfirmationToken, generateOrderNumber } from "../../src/utils/orderNumber.js";
import { buildPaginationMeta, parsePagination } from "../../src/utils/pagination.js";
import { isValidPakistanPhone, normalizePakistanPhone } from "../../src/utils/phone.js";
import { slugify } from "../../src/utils/slugify.js";

describe("Pakistan phone normalization", () => {
  it("normalizes 03XX mobile numbers to +923XXXXXXXXX", () => {
    assert.equal(normalizePakistanPhone("03001234567"), "+923001234567");
    assert.equal(normalizePakistanPhone("0300-123-4567"), "+923001234567");
    assert.equal(normalizePakistanPhone("+92 321 7654321"), "+923217654321");
    assert.equal(normalizePakistanPhone("00923451112233"), "+923451112233");
    assert.equal(normalizePakistanPhone("923001234567"), "+923001234567");
  });

  it("rejects invalid phone numbers", () => {
    assert.equal(isValidPakistanPhone("12345"), false);
    assert.equal(isValidPakistanPhone("0300123"), false);
    assert.equal(isValidPakistanPhone("+14155552671"), false);
    assert.equal(isValidPakistanPhone("not-a-phone"), false);
  });
});

describe("Slug generation", () => {
  it("generates URL-safe lowercase slugs", () => {
    assert.equal(slugify("Anmol Heritage Classic!"), "anmol-heritage-classic");
    assert.equal(slugify("  Men's   Luxury_Watch 2026 "), "mens-luxury-watch-2026");
  });
});

describe("Order number & token utilities", () => {
  it("generates human-readable unique order numbers and random tokens", () => {
    const n1 = generateOrderNumber("WS");
    const n2 = generateOrderNumber("WS");
    assert.match(n1, /^WS-\d{4}-[23456789A-HJ-NP-Z]{6}$/);
    assert.notEqual(n1, n2);

    const t1 = generateConfirmationToken();
    const t2 = generateConfirmationToken();
    assert.equal(t1.length, 48);
    assert.notEqual(t1, t2);
  });
});

describe("Pagination helper", () => {
  it("caps limit and computes totalPages safely", () => {
    const parsed = parsePagination({ page: "2", limit: "500" }, { page: 1, limit: 12, maxLimit: 60 });
    assert.deepEqual(parsed, { page: 2, limit: 60, skip: 60 });
    assert.deepEqual(buildPaginationMeta({ page: 2, limit: 10, total: 25 }), {
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });
});

describe("Order status transition rules", () => {
  it("enforces allowed transitions and terminal states", () => {
    assert.ok(ALLOWED_STATUS_TRANSITIONS.pending.includes("confirmed"));
    assert.ok(ALLOWED_STATUS_TRANSITIONS.pending.includes("cancelled"));
    assert.ok(!ALLOWED_STATUS_TRANSITIONS.pending.includes("delivered"));
    assert.ok(!ALLOWED_STATUS_TRANSITIONS.delivered.includes("cancelled"));
    assert.deepEqual(ALLOWED_STATUS_TRANSITIONS.cancelled, []);
    assert.deepEqual(ALLOWED_STATUS_TRANSITIONS.returned, []);
  });
});

describe("SendGrid order email service", () => {
  it("builds owner alert, customer receipt, payment update, and tracking update payloads", async () => {
    const sent = [];
    const prevOwner = process.env.STORE_OWNER_EMAIL;
    const prevFrom = process.env.SENDGRID_FROM_EMAIL;
    process.env.STORE_OWNER_EMAIL = "owner@anmolwatches.pk";
    process.env.SENDGRID_FROM_EMAIL = "orders@anmolwatches.pk";

    setEmailSenderForTest(async (payload) => {
      sent.push(payload);
      return { statusCode: 202 };
    });

    try {
      const sampleOrder = {
        orderNumber: "WS-2026-TEST01",
        orderStatus: "dispatched",
        paymentMethod: "cod",
        paymentStatus: "paid",
        total: 15500,
        customer: {
          fullName: "Bilal Ahmed",
          phone: "+923001234567",
          email: "bilal@example.com",
          city: "Lahore",
          address: "House 10, Gulberg III",
        },
        items: [{ name: "Anmol Royal Oak", quantity: 1, unitPrice: 15500, lineTotal: 15500 }],
        tracking: {
          carrier: "TCS",
          trackingNumber: "TCS-778899",
          url: "https://tcsexpress.com/track/TCS-778899",
        },
      };

      await sendNewOrderNotification(sampleOrder);
      await sendCustomerOrderPlacedEmail(sampleOrder);
      await sendOrderPaymentUpdateEmail(sampleOrder, { note: "Receipt confirmed" });
      await sendOrderStatusUpdateEmail(sampleOrder, { updateType: "tracking" });

      assert.equal(sent.length, 4);
      assert.equal(sent[0].to, "owner@anmolwatches.pk");
      assert.equal(sent[0].trackingSettings?.clickTracking?.enable, false);
      assert.equal(sent[0].trackingSettings?.openTracking?.enable, false);
      assert.ok(sent[0].headers?.["X-Entity-Ref-ID"]);
      assert.ok(sent[0].html.includes("15,500"));
      assert.ok(sent[0].html.includes("House 10, Gulberg III"));

      assert.equal(sent[1].to, "bilal@example.com");
      assert.match(sent[1].subject, /Order Received #WS-2026-TEST01/);

      assert.equal(sent[2].to, "bilal@example.com");
      assert.match(sent[2].subject, /Payment Confirmed/);
      assert.ok(sent[2].html.includes("Receipt confirmed"));

      assert.equal(sent[3].to, "bilal@example.com");
      assert.match(sent[3].subject, /Shipment Tracking Updated/);
      assert.ok(sent[3].html.includes("TCS-778899"));
      assert.ok(sent[3].html.includes("TCS"));
    } finally {
      setEmailSenderForTest(null);
      if (prevOwner === undefined) delete process.env.STORE_OWNER_EMAIL;
      else process.env.STORE_OWNER_EMAIL = prevOwner;
      if (prevFrom === undefined) delete process.env.SENDGRID_FROM_EMAIL;
      else process.env.SENDGRID_FROM_EMAIL = prevFrom;
    }
  });
});
