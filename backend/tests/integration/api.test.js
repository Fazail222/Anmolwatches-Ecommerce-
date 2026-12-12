import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";

process.env.NODE_ENV = "test";

const { default: app } = await import("../../src/app.js");
const { default: connectDB } = await import("../../src/config/db.js");
const { env } = await import("../../src/config/env.js");
const { Admin } = await import("../../src/models/Admin.js");
const { Category } = await import("../../src/models/Category.js");
const { ContentPage } = await import("../../src/models/ContentPage.js");
const { Customer } = await import("../../src/models/Customer.js");
const { InventoryLog } = await import("../../src/models/InventoryLog.js");
const { Notification } = await import("../../src/models/Notification.js");
const { Order } = await import("../../src/models/Order.js");
const { PendingRegistration } = await import("../../src/models/PendingRegistration.js");
const { Product } = await import("../../src/models/Product.js");
const { StoreSettings } = await import("../../src/models/StoreSettings.js");
const { setGoogleTokenVerifierForTest } = await import("../../src/services/authService.js");
const { setEmailSenderForTest } = await import("../../src/services/orderEmailService.js");

const buildTestMongoUri = (rawUri) => {
  const match = rawUri.match(/^(mongodb(?:\+srv)?:\/\/[^/]+)(\/[^?]*)?(\?.*)?$/);
  if (!match) throw new Error("Unable to derive test database URI");
  return `${match[1]}/anmol_watches_test${match[3] || ""}`;
};

describe("Anmol Watches End-to-End API", () => {
  let adminAgent;
  let customerAAgent;
  let customerBAgent;

  let activeCategoryId;
  let inactiveCategoryId;
  let watchAId;
  let watchBId;
  let unpublishedWatchId;
  let outOfStockWatchId;
  let orderId;
  let orderNumber;
  let confirmationToken;

  before(async () => {
    const testUri = buildTestMongoUri(env.mongoUri);
    await connectDB(testUri);
    await Promise.all([
      Admin.deleteMany({}),
      Category.deleteMany({}),
      ContentPage.deleteMany({}),
      Customer.deleteMany({}),
      InventoryLog.deleteMany({}),
      Notification.deleteMany({}),
      Order.deleteMany({}),
      PendingRegistration.deleteMany({}),
      Product.deleteMany({}),
      StoreSettings.deleteMany({}),
    ]);

    const adminHash = await bcrypt.hash("AdminSecret123!", 10);
    await Admin.create({
      name: "Test Admin",
      email: "admin@test.pk",
      passwordHash: adminHash,
      role: "admin",
      isActive: true,
    });

    await StoreSettings.create({
      singletonKey: "default",
      storeName: "Anmol Watches Test",
      shippingFee: 250,
      freeShippingThreshold: 20000,
      lowStockThreshold: 3,
      paymentMethodsEnabled: ["cod", "bank_transfer"],
      manualPaymentInstructions: "Transfer to Meezan Bank IBAN PK00...",
    });

    adminAgent = request.agent(app);
    customerAAgent = request.agent(app);
    customerBAgent = request.agent(app);
  });

  after(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Category.deleteMany({}),
      ContentPage.deleteMany({}),
      Customer.deleteMany({}),
      InventoryLog.deleteMany({}),
      Notification.deleteMany({}),
      Order.deleteMany({}),
      PendingRegistration.deleteMany({}),
      Product.deleteMany({}),
      StoreSettings.deleteMany({}),
    ]);
    await mongoose.connection.close();
  });

  it("returns API health status and public store settings without admin-only fields", async () => {
    const health = await request(app).get("/api/v1/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
    assert.equal(health.body.data.database, "connected");

    const pubSettings = await request(app).get("/api/v1/settings/public");
    assert.equal(pubSettings.status, 200);
    assert.equal(pubSettings.body.data.shippingFee, 250);
    assert.equal(pubSettings.body.data.lowStockThreshold, undefined);
  });

  const registerAndVerifyCustomer = async (agent, payload) => {
    const sent = [];
    setEmailSenderForTest(async (mail) => {
      sent.push(mail);
      return { statusCode: 202 };
    });
    try {
      const reqRes = await agent.post("/api/v1/auth/register").send(payload);
      assert.equal(reqRes.status, 200);
      assert.equal(reqRes.body.data.otpRequired, true);
      assert.equal(sent.length, 1);
      const otp = sent[0].text.match(/\b(\d{6})\b/)[1];
      return await agent
        .post("/api/v1/auth/register/verify")
        .send({ email: payload.email, otp });
    } finally {
      setEmailSenderForTest(null);
    }
  };

  it("blocks unauthenticated and customer-authenticated access to admin endpoints", async () => {
    const unauth = await request(app).get("/api/v1/admin/dashboard");
    assert.equal(unauth.status, 401);
    assert.equal(unauth.body.success, false);
    assert.equal(unauth.body.error.code, "ADMIN_UNAUTHORIZED");

    const reg = await registerAndVerifyCustomer(customerAAgent, {
      name: "Ayesha Khan",
      email: "AYESHA@example.com",
      password: "Password123!",
      phone: "03001234567",
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.data.customer.email, "ayesha@example.com");
    assert.equal(reg.body.data.customer.phone, "+923001234567");
    assert.equal(reg.body.data.customer.passwordHash, undefined);

    const customerOnAdmin = await customerAAgent.get("/api/v1/admin/dashboard");
    assert.equal(customerOnAdmin.status, 401);
  });

  it("rejects duplicate normalized customer emails and manages profile & addresses", async () => {
    const dup = await request(app).post("/api/v1/auth/register").send({
      name: "Duplicate",
      email: "ayesha@example.com",
      password: "Password123!",
    });
    assert.equal(dup.status, 409);

    const me = await customerAAgent.get("/api/v1/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.data.customer.email, "ayesha@example.com");

    const prof = await customerAAgent
      .patch("/api/v1/account/profile")
      .send({ name: "Ayesha K.", phone: "0321-7654321" });
    assert.equal(prof.status, 200);
    assert.equal(prof.body.data.customer.phone, "+923217654321");

    const addr1 = await customerAAgent.post("/api/v1/account/addresses").send({
      label: "Home",
      fullName: "Ayesha K.",
      phone: "03217654321",
      city: "Lahore",
      address: "House 12, Block B, Model Town",
    });
    assert.equal(addr1.status, 201);
    assert.equal(addr1.body.data[0].isDefault, true);
  });

  it("authenticates admin, creates categories & products, and enforces visibility rules", async () => {
    const badLogin = await adminAgent.post("/api/v1/admin/auth/login").send({
      email: "admin@test.pk",
      password: "WrongPassword",
    });
    assert.equal(badLogin.status, 401);

    const login = await adminAgent.post("/api/v1/admin/auth/login").send({
      email: "admin@test.pk",
      password: "AdminSecret123!",
    });
    assert.equal(login.status, 200);

    const activeCat = await adminAgent.post("/api/v1/admin/categories").send({
      name: "Luxury Watches",
      sortOrder: 1,
    });
    assert.equal(activeCat.status, 201);
    activeCategoryId = activeCat.body.data._id;

    const inactiveCat = await adminAgent.post("/api/v1/admin/categories").send({
      name: "Hidden Category",
      isActive: false,
    });
    assert.equal(inactiveCat.status, 201);
    inactiveCategoryId = inactiveCat.body.data._id;

    // Published watch A (with sale price)
    const prodA = await adminAgent.post("/api/v1/admin/products").send({
      name: "Anmol Royal Oak",
      sku: "aw-roy-01",
      description: "Brushed steel luxury watch with sapphire glass.",
      categoryId: activeCategoryId,
      brand: "Anmol",
      images: [{ url: "https://example.com/watch-a-1.jpg", alt: "Front" }],
      price: 15000,
      salePrice: 12000,
      stock: 5,
      isFeatured: true,
      isPublished: true,
    });
    assert.equal(prodA.status, 201);
    assert.equal(prodA.body.data.sku, "AW-ROY-01");
    watchAId = prodA.body.data._id;

    // Duplicate SKU conflict
    const dupSku = await adminAgent.post("/api/v1/admin/products").send({
      name: "Another Watch",
      sku: "AW-ROY-01",
      description: "Duplicate SKU test description.",
      categoryId: activeCategoryId,
      images: [{ url: "https://example.com/dup.jpg" }],
      price: 5000,
      isPublished: true,
    });
    assert.equal(dupSku.status, 409);

    // Published watch B (higher price, stock 3 for concurrency test)
    const prodB = await adminAgent.post("/api/v1/admin/products").send({
      name: "Anmol Sovereign Chrono",
      sku: "AW-SOV-02",
      description: "Chronograph watch with leather strap.",
      categoryId: activeCategoryId,
      brand: "ChronoX",
      images: [{ url: "https://example.com/watch-b-1.jpg", alt: "Front" }],
      price: 25000,
      stock: 3,
      isPublished: true,
    });
    assert.equal(prodB.status, 201);
    watchBId = prodB.body.data._id;

    // Unpublished watch
    const prodDraft = await adminAgent.post("/api/v1/admin/products").send({
      name: "Draft Watch",
      sku: "AW-DRF-03",
      description: "Draft watch not ready for public.",
      categoryId: activeCategoryId,
      price: 8000,
      stock: 10,
      isPublished: false,
    });
    assert.equal(prodDraft.status, 201);
    unpublishedWatchId = prodDraft.body.data._id;

    // Published watch in inactive category
    const prodHiddenCat = await adminAgent.post("/api/v1/admin/products").send({
      name: "Hidden Category Watch",
      sku: "AW-HID-04",
      description: "Published but belongs to inactive category.",
      categoryId: inactiveCategoryId,
      images: [{ url: "https://example.com/hidden.jpg" }],
      price: 9000,
      stock: 4,
      isPublished: true,
    });
    assert.equal(prodHiddenCat.status, 201);

    // Out-of-stock published watch
    const prodOos = await adminAgent.post("/api/v1/admin/products").send({
      name: "Sold Out Watch",
      sku: "AW-OOS-05",
      description: "Out of stock watch for testing.",
      categoryId: activeCategoryId,
      images: [{ url: "https://example.com/oos.jpg" }],
      price: 10000,
      stock: 0,
      isPublished: true,
    });
    assert.equal(prodOos.status, 201);
    outOfStockWatchId = prodOos.body.data._id;

    // Attach second image & reorder on Watch A
    const attach = await adminAgent
      .post(`/api/v1/admin/products/${watchAId}/images`)
      .send({ images: [{ url: "https://example.com/watch-a-2.jpg", alt: "Side" }] });
    assert.equal(attach.status, 200);
    assert.equal(attach.body.data.length, 2);

    const [img1, img2] = attach.body.data;
    const reorder = await adminAgent
      .patch(`/api/v1/admin/products/${watchAId}/images/order`)
      .send({ imageIds: [img2._id, img1._id] });
    assert.equal(reorder.status, 200);
    assert.equal(reorder.body.data[0]._id, img2._id);

    // Public catalogue check: only active-category + published products appear (watchA, watchB, outOfStockWatch)
    const pubList = await request(app).get("/api/v1/products?sort=price_asc");
    assert.equal(pubList.status, 200);
    const slugs = pubList.body.data.map((p) => p.slug);
    assert.ok(slugs.includes("anmol-royal-oak"));
    assert.ok(slugs.includes("anmol-sovereign-chrono"));
    assert.ok(!slugs.includes("draft-watch"));
    assert.ok(!slugs.includes("hidden-category-watch"));
    assert.equal(pubList.body.data[0].lowStockThreshold, undefined);

    // Effective price sorting (10000 < 12000 < 25000)
    assert.equal(pubList.body.data[0].slug, "sold-out-watch");
    assert.equal(pubList.body.data[1].slug, "anmol-royal-oak");

    // Invalid filter rejected
    const badFilter = await request(app).get("/api/v1/products?minPrice=5000&maxPrice=1000");
    assert.equal(badFilter.status, 400);

    // Slug detail 200 & 404
    const detail = await request(app).get("/api/v1/products/anmol-royal-oak");
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.salePrice, 12000);

    const missing = await request(app).get("/api/v1/products/does-not-exist");
    assert.equal(missing.status, 404);
  });

  it("requires auth for checkout, computes server prices, enforces idempotency and confirmation token", async () => {
    const unauthOrder = await request(app).post("/api/v1/orders").send({
      idempotencyKey: "unauth-key-12345",
      items: [{ productId: watchAId, quantity: 1 }],
      customer: {
        fullName: "Guest",
        phone: "03001234567",
        city: "Lahore",
        address: "123 Main Street",
      },
      paymentMethod: "cod",
    });
    assert.equal(unauthOrder.status, 401);

    // Disabled payment method rejected
    const disabledPay = await customerAAgent.post("/api/v1/orders").send({
      idempotencyKey: "disabled-pay-12345",
      items: [{ productId: watchAId, quantity: 1 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "jazzcash",
    });
    assert.equal(disabledPay.status, 400);
    assert.equal(disabledPay.body.error.code, "PAYMENT_METHOD_DISABLED");

    // Draft / Out-of-stock rejected
    const draftOrder = await customerAAgent.post("/api/v1/orders").send({
      idempotencyKey: "draft-order-12345",
      items: [{ productId: unpublishedWatchId, quantity: 1 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "cod",
    });
    assert.equal(draftOrder.status, 400);

    const oosOrder = await customerAAgent.post("/api/v1/orders").send({
      idempotencyKey: "oos-order-12345",
      items: [{ productId: outOfStockWatchId, quantity: 1 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "cod",
    });
    assert.equal(oosOrder.status, 409);
    assert.equal(oosOrder.body.error.code, "OUT_OF_STOCK");

    // Valid order (client tries passing bogus price/total which Zod strips and server ignores)
    const orderPayload = {
      idempotencyKey: "checkout-attempt-001",
      items: [{ productId: watchAId, quantity: 1 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "cod",
      subtotal: 1,
      total: 1,
    };

    const created = await customerAAgent.post("/api/v1/orders").send(orderPayload);
    assert.equal(created.status, 201);
    assert.equal(created.body.data.subtotal, 12000); // uses salePrice!
    assert.equal(created.body.data.shippingFee, 250);
    assert.equal(created.body.data.total, 12250);
    assert.equal(created.body.data.orderStatus, "pending");
    assert.equal(created.body.data.paymentStatus, "unpaid");

    orderId = created.body.data._id;
    orderNumber = created.body.data.orderNumber;
    confirmationToken = created.body.data.confirmationToken;

    // Idempotent replay does NOT create second order or deduct stock again
    const replay = await customerAAgent.post("/api/v1/orders").send(orderPayload);
    assert.equal(replay.status, 200);
    assert.equal(replay.body.data.orderNumber, orderNumber);
    assert.equal(replay.body.meta.idempotentReplay, true);

    const watchAfterOrder = await Product.findById(watchAId).lean();
    assert.equal(watchAfterOrder.stock, 4); // started at 5, deducted 1 once

    // Confirmation lookup requires token or owning account
    const unauthConfirm = await request(app).get(`/api/v1/orders/confirmation/${orderNumber}`);
    assert.equal(unauthConfirm.status, 403);

    const tokenConfirm = await request(app).get(
      `/api/v1/orders/confirmation/${orderNumber}?token=${confirmationToken}`
    );
    assert.equal(tokenConfirm.status, 200);
    assert.equal(tokenConfirm.body.data.orderNumber, orderNumber);
    assert.equal(tokenConfirm.body.data.customer.address, undefined);
  });

  it("isolates customer orders from other customers", async () => {
    const regB = await registerAndVerifyCustomer(customerBAgent, {
      name: "Bilal Ahmed",
      email: "bilal@example.com",
      password: "Password123!",
    });
    assert.equal(regB.status, 201);

    const otherOrder = await customerBAgent.get(`/api/v1/account/orders/${orderId}`);
    assert.equal(otherOrder.status, 404);

    const ownOrder = await customerAAgent.get(`/api/v1/account/orders/${orderId}`);
    assert.equal(ownOrder.status, 200);
    assert.equal(ownOrder.body.data.orderNumber, orderNumber);
  });

  it("prevents overselling under concurrent checkouts", async () => {
    // watchBId has stock = 3; two concurrent orders each requesting 2 units
    const req1 = customerAAgent.post("/api/v1/orders").send({
      idempotencyKey: "concurrent-order-A",
      items: [{ productId: watchBId, quantity: 2 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "bank_transfer",
    });

    const req2 = customerBAgent.post("/api/v1/orders").send({
      idempotencyKey: "concurrent-order-B",
      items: [{ productId: watchBId, quantity: 2 }],
      customer: {
        fullName: "Bilal Ahmed",
        phone: "03009998877",
        city: "Karachi",
        address: "Flat 4, Clifton Block 2",
      },
      paymentMethod: "cod",
    });

    const [res1, res2] = await Promise.all([req1, req2]);
    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const watchBAfter = await Product.findById(watchBId).lean();
    assert.equal(watchBAfter.stock, 1); // 3 - 2 = 1, never negative!

    // Free shipping threshold (>= 20000 -> 0 shippingFee) verified on the 25000x2=50000 order
    const winning = res1.status === 201 ? res1 : res2;
    assert.equal(winning.body.data.shippingFee, 0);
    assert.equal(winning.body.data.total, 50000);
  });

  it("enforces order transitions, single cancellation restock, inventory logs, archival, and dashboard", async () => {
    // Invalid status transition pending -> delivered
    const badTransition = await adminAgent
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ orderStatus: "delivered" });
    assert.equal(badTransition.status, 400);

    // Valid status transitions: pending -> confirmed -> processing
    const confirm = await adminAgent
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ orderStatus: "confirmed", note: "Phone verified" });
    assert.equal(confirm.status, 200);
    assert.equal(confirm.body.data.orderStatus, "confirmed");

    // Cancel order -> restores stock once (watchA stock 4 -> 5)
    const cancel1 = await adminAgent
      .post(`/api/v1/admin/orders/${orderId}/cancel`)
      .send({ note: "Customer requested cancel" });
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.body.data.orderStatus, "cancelled");
    assert.equal(cancel1.body.data.stockReserved, false);

    let watchA = await Product.findById(watchAId).lean();
    assert.equal(watchA.stock, 5);

    // Repeated cancel -> 409 and stock does NOT increment again!
    const cancel2 = await adminAgent
      .post(`/api/v1/admin/orders/${orderId}/cancel`)
      .send({ note: "Duplicate cancel attempt" });
    assert.equal(cancel2.status, 409);

    watchA = await Product.findById(watchAId).lean();
    assert.equal(watchA.stock, 5);

    // Inventory manual adjustment & negative-stock guard
    const negAdjust = await adminAgent
      .post(`/api/v1/admin/inventory/${watchAId}/adjust`)
      .send({ delta: -10, note: "Trying to go negative" });
    assert.equal(negAdjust.status, 400);

    const posAdjust = await adminAgent
      .post(`/api/v1/admin/inventory/${watchAId}/adjust`)
      .send({ delta: -3, note: "Damaged strap inspection hold" });
    assert.equal(posAdjust.status, 200);
    assert.equal(posAdjust.body.data.product.stock, 2);

    // Low stock list (threshold = 3 -> watchA stock 2 & watchB stock 1 & outOfStock 0)
    const lowStock = await adminAgent.get("/api/v1/admin/inventory?lowStockOnly=true");
    assert.equal(lowStock.status, 200);
    assert.ok(lowStock.body.data.some((p) => p._id === watchAId));

    // Product with order history archives instead of hard deleting
    const archiveRes = await adminAgent.delete(`/api/v1/admin/products/${watchAId}`);
    assert.equal(archiveRes.status, 200);
    assert.equal(archiveRes.body.data.action, "archived");
    assert.equal(archiveRes.body.data.product.isArchived, true);
    assert.equal(archiveRes.body.data.product.isPublished, false);

    // Product without order history deletes cleanly
    const deleteRes = await adminAgent.delete(`/api/v1/admin/products/${unpublishedWatchId}`);
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.data.action, "deleted");

    // Admin search orders by phone
    const orderSearch = await adminAgent.get("/api/v1/admin/orders?search=03217654321");
    assert.equal(orderSearch.status, 200);
    assert.ok(orderSearch.body.data.length >= 1);

    // Find the active non-cancelled watchB order and verify payment, tracking, notes, and dashboard sales
    const activeOrder = await Order.findOne({ orderStatus: "pending" }).lean();
    assert.ok(activeOrder);

    const payRes = await adminAgent
      .patch(`/api/v1/admin/orders/${activeOrder._id}/payment`)
      .send({ paymentStatus: "paid", note: "Payment verified" });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.body.data.paymentStatus, "paid");

    const trackRes = await adminAgent
      .patch(`/api/v1/admin/orders/${activeOrder._id}/tracking`)
      .send({ carrier: "TCS", trackingNumber: "TCS-998877", url: "https://tcsexpress.com/track/TCS-998877" });
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.body.data.tracking.trackingNumber, "TCS-998877");

    const noteRes = await adminAgent
      .patch(`/api/v1/admin/orders/${activeOrder._id}/notes`)
      .send({ adminNote: "Customer requested evening delivery" });
    assert.equal(noteRes.status, 200);
    assert.equal(noteRes.body.data.adminNote, "Customer requested evening delivery");

    // Dashboard metrics reflect verified paid sales
    const dash = await adminAgent.get("/api/v1/admin/dashboard");
    assert.equal(dash.status, 200);
    assert.ok(dash.body.data.orders.total >= 2);
    assert.equal(dash.body.data.sales.verifiedSalesTotal, 50000);
    assert.equal(dash.body.data.sales.paidOrderCount, 1);
    assert.equal(dash.body.data.sales.currency, "PKR");

    // NoSQL operator injection payload is rejected/stripped cleanly
    const sqliLogin = await request(app).post("/api/v1/auth/login").send({
      email: { $gt: "" },
      password: { $ne: "" },
    });
    assert.equal(sqliLogin.status, 400);

    // Content page HTML sanitization
    const upsertPage = await adminAgent.put("/api/v1/admin/content/faq").send({
      title: "FAQ",
      content: "<p>Safe text</p><script>alert('xss')</script>",
      isPublished: true,
    });
    assert.equal(upsertPage.status, 200);
    assert.ok(!upsertPage.body.data.content.includes("<script>"));

    const getPage = await request(app).get("/api/v1/content/faq");
    assert.equal(getPage.status, 200);
    assert.equal(getPage.body.data.content, "<p>Safe text</p>");
  });

  it("allows admin to delete an order and restores stock for unfulfilled orders", async () => {
    const watchBBefore = await Product.findById(watchBId).lean();
    assert.equal(watchBBefore.stock, 1);

    // Place a fresh pending order for watchB (quantity 1 -> stock becomes 0)
    const newOrderRes = await customerAAgent.post("/api/v1/orders").send({
      idempotencyKey: "delete-order-test-001",
      items: [{ productId: watchBId, quantity: 1 }],
      customer: {
        fullName: "Ayesha K.",
        phone: "03217654321",
        city: "Lahore",
        address: "House 12, Block B, Model Town",
      },
      paymentMethod: "cod",
    });
    assert.equal(newOrderRes.status, 201);
    const createdOrderId = newOrderRes.body.data._id;

    const watchBMid = await Product.findById(watchBId).lean();
    assert.equal(watchBMid.stock, 0);

    // Customer cannot delete orders
    const forbiddenDelete = await customerAAgent.delete(`/api/v1/admin/orders/${createdOrderId}`);
    assert.equal(forbiddenDelete.status, 401);

    // Admin deletes the pending order -> stock restored back to 1
    const delRes = await adminAgent.delete(`/api/v1/admin/orders/${createdOrderId}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);
    assert.equal(delRes.body.data.restocked, true);

    const watchBAfter = await Product.findById(watchBId).lean();
    assert.equal(watchBAfter.stock, 1);

    // Deleted order is gone
    const fetchDeleted = await adminAgent.get(`/api/v1/admin/orders/${createdOrderId}`);
    assert.equal(fetchDeleted.status, 404);
  });

  it("supports Google Sign-In, persists avatar photo, links existing accounts, and guards password login", async () => {
    const cfg = await request(app).get("/api/v1/auth/google/config");
    assert.equal(cfg.status, 200);
    assert.equal(typeof cfg.body.data.enabled, "boolean");

    setGoogleTokenVerifierForTest(async (token) => {
      if (token === "unverified-google-token-value") {
        return {
          sub: "google-sub-unverified",
          email: "unverified@example.com",
          email_verified: false,
          name: "Unverified User",
        };
      }
      if (token === "existing-ayesha-google-token") {
        return {
          sub: "google-sub-ayesha",
          email: "AYESHA@example.com",
          email_verified: true,
          name: "Ayesha Khan",
          picture: "https://lh3.googleusercontent.com/a/ayesha-photo",
        };
      }
      return {
        sub: "google-sub-new-user-1",
        email: "zainab.google@example.com",
        email_verified: true,
        name: "Zainab Ali",
        picture: "https://lh3.googleusercontent.com/a/zainab-photo",
      };
    });

    try {
      // Reject unverified Google email
      const unverified = await request(app)
        .post("/api/v1/auth/google")
        .send({ credential: "unverified-google-token-value" });
      assert.equal(unverified.status, 401);

      // New customer via Google Sign-In
      const googleAgent = request.agent(app);
      const gRes = await googleAgent
        .post("/api/v1/auth/google")
        .send({ credential: "valid-new-google-token-123456" });
      assert.equal(gRes.status, 200);
      assert.equal(gRes.body.data.customer.email, "zainab.google@example.com");
      assert.equal(gRes.body.data.customer.avatar, "https://lh3.googleusercontent.com/a/zainab-photo");
      assert.equal(gRes.body.data.customer.authProvider, "google");

      // /auth/me returns the avatar URL for navbar display
      const meRes = await googleAgent.get("/api/v1/auth/me");
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.customer.avatar, "https://lh3.googleusercontent.com/a/zainab-photo");

      // Password login on Google-only account is rejected cleanly with 401 USE_GOOGLE_LOGIN
      const pwAttempt = await request(app).post("/api/v1/auth/login").send({
        email: "zainab.google@example.com",
        password: "AnyPassword123!",
      });
      assert.equal(pwAttempt.status, 401);
      assert.equal(pwAttempt.body.error.code, "USE_GOOGLE_LOGIN");

      // Links Google photo & ID onto existing local customer
      const linkRes = await request(app)
        .post("/api/v1/auth/google")
        .send({ credential: "existing-ayesha-google-token" });
      assert.equal(linkRes.status, 200);
      assert.equal(linkRes.body.data.customer.email, "ayesha@example.com");
      assert.equal(linkRes.body.data.customer.avatar, "https://lh3.googleusercontent.com/a/ayesha-photo");
    } finally {
      setGoogleTokenVerifierForTest(null);
    }
  });

  it("supports forgot password email OTP, OTP brute-force protection, verification, and password update", async () => {
    const sentEmails = [];
    setEmailSenderForTest(async (payload) => {
      sentEmails.push(payload);
      return { statusCode: 202 };
    });

    try {
      // Unknown email returns 200 without leaking existence or sending mail
      const unknownReq = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: "nobody@example.com" });
      assert.equal(unknownReq.status, 200);
      assert.equal(sentEmails.length, 0);

      // Known customer requests OTP
      const req1 = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: "ayesha@example.com" });
      assert.equal(req1.status, 200);
      assert.equal(sentEmails.length, 1);
      assert.equal(sentEmails[0].to, "ayesha@example.com");

      const otpMatch1 = sentEmails[0].text.match(/\b(\d{6})\b/);
      assert.ok(otpMatch1);
      const otp1 = otpMatch1[1];
      const wrongOtp = otp1 === "000000" ? "111111" : "000000";

      // Rejects wrong OTP and locks after 5 attempts
      for (let i = 0; i < 5; i += 1) {
        const badVerify = await request(app)
          .post("/api/v1/auth/forgot-password/verify")
          .send({ email: "ayesha@example.com", otp: wrongOtp });
        assert.equal(badVerify.status, 400);
      }
      const lockedVerify = await request(app)
        .post("/api/v1/auth/forgot-password/verify")
        .send({ email: "ayesha@example.com", otp: otp1 });
      assert.equal(lockedVerify.status, 400);

      // Request fresh OTP and verify
      const req2 = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: "ayesha@example.com" });
      assert.equal(req2.status, 200);
      assert.equal(sentEmails.length, 2);
      const otp2 = sentEmails[1].text.match(/\b(\d{6})\b/)[1];

      const verifyOk = await request(app)
        .post("/api/v1/auth/forgot-password/verify")
        .send({ email: "ayesha@example.com", otp: otp2 });
      assert.equal(verifyOk.status, 200);
      assert.ok(verifyOk.body.data.resetToken);
      const { resetToken } = verifyOk.body.data;

      // Rejects bad reset token
      const badReset = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({
          email: "ayesha@example.com",
          resetToken: "0".repeat(64),
          newPassword: "NewStrongPassword123!",
        });
      assert.equal(badReset.status, 400);

      // Valid reset updates password
      const resetOk = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({
          email: "ayesha@example.com",
          resetToken,
          newPassword: "NewStrongPassword123!",
        });
      assert.equal(resetOk.status, 200);

      // Old password fails, new password succeeds
      const oldLogin = await request(app).post("/api/v1/auth/login").send({
        email: "ayesha@example.com",
        password: "Password123!",
      });
      assert.equal(oldLogin.status, 401);

      const newLogin = await request(app).post("/api/v1/auth/login").send({
        email: "ayesha@example.com",
        password: "NewStrongPassword123!",
      });
      assert.equal(newLogin.status, 200);
      assert.equal(newLogin.body.data.customer.email, "ayesha@example.com");
    } finally {
      setEmailSenderForTest(null);
    }
  });

  it("requires email OTP verification before creating a new customer account", async () => {
    const sentEmails = [];
    setEmailSenderForTest(async (payload) => {
      sentEmails.push(payload);
      return { statusCode: 202 };
    });

    try {
      const otpAgent = request.agent(app);

      // Step 1: Submit registration details -> sends OTP, does not authenticate or create Customer yet
      const initRes = await otpAgent.post("/api/v1/auth/register").send({
        name: "Hamza Tariq",
        email: "Hamza.Otp@example.com",
        password: "Password123!",
        phone: "03019876543",
      });
      assert.equal(initRes.status, 200);
      assert.equal(initRes.body.data.otpRequired, true);
      assert.equal(sentEmails.length, 1);
      assert.equal(sentEmails[0].to, "hamza.otp@example.com");

      const unauthMe = await otpAgent.get("/api/v1/auth/me");
      assert.equal(unauthMe.status, 401);

      const otp1 = sentEmails[0].text.match(/\b(\d{6})\b/)[1];
      const wrongOtp = otp1 === "000000" ? "111111" : "000000";

      // Brute-force lockout after 5 wrong OTP attempts
      for (let i = 0; i < 5; i += 1) {
        const badVerify = await otpAgent
          .post("/api/v1/auth/register/verify")
          .send({ email: "hamza.otp@example.com", otp: wrongOtp });
        assert.equal(badVerify.status, 400);
      }
      const lockedVerify = await otpAgent
        .post("/api/v1/auth/register/verify")
        .send({ email: "hamza.otp@example.com", otp: otp1 });
      assert.equal(lockedVerify.status, 400);

      // Resend fresh OTP
      const resendRes = await otpAgent.post("/api/v1/auth/register").send({
        name: "Hamza Tariq",
        email: "hamza.otp@example.com",
        password: "Password123!",
        phone: "03019876543",
      });
      assert.equal(resendRes.status, 200);
      assert.equal(sentEmails.length, 2);
      const otp2 = sentEmails[1].text.match(/\b(\d{6})\b/)[1];

      // Step 2: Verify OTP -> creates customer, sets auth cookie, allows /auth/me
      const verifyOk = await otpAgent
        .post("/api/v1/auth/register/verify")
        .send({ email: "hamza.otp@example.com", otp: otp2 });
      assert.equal(verifyOk.status, 201);
      assert.equal(verifyOk.body.data.customer.email, "hamza.otp@example.com");
      assert.equal(verifyOk.body.data.customer.phone, "+923019876543");

      const authedMe = await otpAgent.get("/api/v1/auth/me");
      assert.equal(authedMe.status, 200);
      assert.equal(authedMe.body.data.customer.email, "hamza.otp@example.com");
    } finally {
      setEmailSenderForTest(null);
    }
  });

  it("creates detailed in-app notifications for both admin and customer on order placement and supports mark-read", async () => {
    const adminList = await adminAgent.get("/api/v1/admin/notifications");
    assert.equal(adminList.status, 200);
    assert.ok(adminList.body.data.unreadCount >= 1);
    const adminOrderNotif = adminList.body.data.notifications.find(
      (n) => n.orderNumber === orderNumber && n.type === "order_placed"
    );
    assert.ok(adminOrderNotif);
    assert.ok(adminOrderNotif.details.total > 0);
    assert.equal(adminOrderNotif.details.city, "Lahore");

    const custAList = await customerAAgent.get("/api/v1/account/notifications");
    assert.equal(custAList.status, 200);
    assert.ok(custAList.body.data.unreadCount >= 1);
    const custOrderNotif = custAList.body.data.notifications.find(
      (n) => n.orderNumber === orderNumber && n.type === "order_placed"
    );
    assert.ok(custOrderNotif);
    assert.ok(custOrderNotif.link.includes("/account/orders/"));

    // Isolated from other customers
    const custBList = await customerBAgent.get("/api/v1/account/notifications");
    assert.equal(custBList.status, 200);
    assert.equal(
      custBList.body.data.notifications.some((n) => n.orderNumber === orderNumber),
      false
    );

    // Mark single admin notification read & mark all customer notifications read
    const readOne = await adminAgent.patch(
      `/api/v1/admin/notifications/${adminOrderNotif._id}/read`
    );
    assert.equal(readOne.status, 200);
    assert.equal(readOne.body.data.notification.isRead, true);

    const readAllCust = await customerAAgent.patch("/api/v1/account/notifications/read-all");
    assert.equal(readAllCust.status, 200);

    const custAfter = await customerAAgent.get("/api/v1/account/notifications");
    assert.equal(custAfter.body.data.unreadCount, 0);
  });
});
