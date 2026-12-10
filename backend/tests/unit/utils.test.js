import assert from "node:assert/strict";
import { describe, it } from "node:test";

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
