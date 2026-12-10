import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import "../config/env.js";
import { Admin } from "../models/Admin.js";
import { Category } from "../models/Category.js";
import { ContentPage } from "../models/ContentPage.js";
import { InventoryLog } from "../models/InventoryLog.js";
import { Product } from "../models/Product.js";
import { getOrCreateSettings } from "../services/settingsService.js";

const SAMPLE_CATEGORIES = [
  {
    name: "Men's Watches",
    slug: "mens-watches",
    description: "Classic and modern timepieces crafted for men.",
    sortOrder: 1,
    isActive: true,
  },
  {
    name: "Women's Watches",
    slug: "womens-watches",
    description: "Elegant wristwatches designed for women.",
    sortOrder: 2,
    isActive: true,
  },
  {
    name: "Chronograph",
    slug: "chronograph",
    description: "Precision multi-dial chronograph watches.",
    sortOrder: 3,
    isActive: true,
  },
  {
    name: "Automatic & Mechanical",
    slug: "automatic-mechanical",
    description: "Self-winding mechanical movements for collectors.",
    sortOrder: 4,
    isActive: true,
  },
];

const DEFAULT_CONTENT_PAGES = [
  {
    slug: "about",
    title: "About Anmol Watches",
    content:
      "<h2>Our Story</h2><p>Anmol Watches brings curated, reliable timepieces to watch enthusiasts across Pakistan with transparent pricing and dependable after-sales support.</p>",
    isPublished: true,
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    content:
      "<h2>Delivery &amp; Orders</h2><p>Orders are delivered nationwide within 2 to 5 business days via trusted courier partners.</p>",
    isPublished: true,
  },
  {
    slug: "returns",
    title: "Returns & Exchange Policy",
    content:
      "<h2>7-Day Return Policy</h2><p>Unworn watches in original packaging with intact tags may be returned or exchanged within 7 days of delivery.</p>",
    isPublished: true,
  },
  {
    slug: "shipping",
    title: "Shipping Policy",
    content:
      "<h2>Nationwide Shipping</h2><p>Cash on Delivery is available across Pakistan. Orders are confirmed before dispatch.</p>",
    isPublished: true,
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    content:
      "<h2>Customer Privacy</h2><p>We collect only the contact and delivery details required to fulfill your orders and provide support.</p>",
    isPublished: true,
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    content:
      "<h2>Terms of Service</h2><p>All prices are listed in PKR. Product availability and prices are confirmed at checkout.</p>",
    isPublished: true,
  },
];

const seed = async () => {
  const withSample = process.argv.includes("--sample");

  await connectDB();

  // 1. Ensure default StoreSettings exists
  await getOrCreateSettings();
  console.log("StoreSettings verified.");

  // 2. Seed initial Admin if credentials are provided via env
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "").toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "";
  const adminName = (process.env.SEED_ADMIN_NAME || "Store Admin").trim();

  let adminDoc = null;
  if (adminEmail && adminPassword) {
    adminDoc = await Admin.findOne({ email: adminEmail });
    if (!adminDoc) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      adminDoc = await Admin.create({
        email: adminEmail,
        name: adminName,
        passwordHash,
        role: "admin",
        isActive: true,
      });
      console.log(`Seeded initial admin: ${adminEmail}`);
    } else {
      console.log(`Admin already exists: ${adminEmail}`);
    }
  } else {
    console.log(
      "Skipping admin creation (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in env to seed an admin)."
    );
  }

  // 3. Seed default policy/info pages if missing
  for (const page of DEFAULT_CONTENT_PAGES) {
    await ContentPage.findOneAndUpdate(
      { slug: page.slug },
      { $setOnInsert: page },
      { upsert: true, returnDocument: "after" }
    );
  }
  console.log("Default content pages verified.");

  // 4. Optional sample categories & products
  if (withSample) {
    const categoryDocs = {};
    for (const cat of SAMPLE_CATEGORIES) {
      const doc = await Category.findOneAndUpdate(
        { slug: cat.slug },
        { $setOnInsert: cat },
        { upsert: true, returnDocument: "after" }
      );
      categoryDocs[cat.slug] = doc;
    }

    const sampleProducts = [
      {
        name: "Anmol Heritage Classic Leather",
        slug: "anmol-heritage-classic-leather",
        sku: "AW-HER-001",
        description:
          "Minimalist dress timepiece featuring a brushed stainless steel case and genuine Italian leather strap.",
        categoryId: categoryDocs["mens-watches"]._id,
        brand: "Anmol",
        images: [
          {
            url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800",
            alt: "Anmol Heritage Classic Leather Watch",
            sortOrder: 0,
          },
        ],
        price: 14500,
        salePrice: 12900,
        stock: 15,
        specifications: {
          movement: "Japanese Quartz",
          strapMaterial: "Genuine Leather",
          caseMaterial: "316L Stainless Steel",
          dialColor: "Ivory White",
          caseSize: "40mm",
          waterResistance: "5 ATM",
        },
        warranty: "1 Year Movement Warranty",
        isFeatured: true,
        isPublished: true,
      },
      {
        name: "Anmol Chronograph Obsidian Steel",
        slug: "anmol-chronograph-obsidian-steel",
        sku: "AW-CHR-002",
        description:
          "Precision 3-subdial chronograph engineered with sapphire-coated crystal and solid steel bracelet.",
        categoryId: categoryDocs["chronograph"]._id,
        brand: "Anmol",
        images: [
          {
            url: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=800",
            alt: "Anmol Chronograph Obsidian Steel",
            sortOrder: 0,
          },
        ],
        price: 22000,
        salePrice: null,
        stock: 10,
        specifications: {
          movement: "Miyota Chronograph Quartz",
          strapMaterial: "Stainless Steel",
          caseMaterial: "316L Stainless Steel",
          dialColor: "Matte Black",
          caseSize: "42mm",
          waterResistance: "10 ATM",
        },
        warranty: "1 Year Movement Warranty",
        isFeatured: true,
        isPublished: true,
      },
      {
        name: "Anmol Aurora Rose Mesh",
        slug: "anmol-aurora-rose-mesh",
        sku: "AW-AUR-003",
        description:
          "Slim rose-gold Milanese mesh watch crafted for effortless everyday elegance.",
        categoryId: categoryDocs["womens-watches"]._id,
        brand: "Anmol",
        images: [
          {
            url: "https://images.unsplash.com/photo-1548171915-e79a380a2a4b?w=800",
            alt: "Anmol Aurora Rose Mesh Watch",
            sortOrder: 0,
          },
        ],
        price: 11500,
        salePrice: 9900,
        stock: 12,
        specifications: {
          movement: "Japanese Quartz",
          strapMaterial: "Milanese Steel Mesh",
          caseMaterial: "Stainless Steel",
          dialColor: "Mother of Pearl",
          caseSize: "34mm",
          waterResistance: "3 ATM",
        },
        warranty: "1 Year Movement Warranty",
        isFeatured: true,
        isPublished: true,
      },
    ];

    for (const prod of sampleProducts) {
      const existing = await Product.findOne({ sku: prod.sku }).lean();
      if (!existing) {
        const created = await Product.create(prod);
        await InventoryLog.create({
          productId: created._id,
          delta: created.stock,
          stockAfter: created.stock,
          reason: "initial_stock",
          note: "Seeded sample product stock",
          actorAdminId: adminDoc?._id || null,
        });
      }
    }
    console.log("Sample categories and products seeded.");
  }

  await mongoose.connection.close();
  console.log("Seed completed.");
};

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.connection.close();
  process.exit(1);
});
