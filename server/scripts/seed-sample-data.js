/**
 * Adds sample banner sliders and products.
 *   node server/scripts/seed-sample-data.js            -> dry run (read-only)
 *   node server/scripts/seed-sample-data.js --apply    -> writes to the DB
 * Uses .env.development unless NODE_ENV=production.
 * Products are attached to every existing Location (using its supplierId).
 */
const mongoose = require("mongoose");
const config = require("../configs/config");
const Slider = require("../models/slider-image");
const Product = require("../models/product");
const Location = require("../models/location");

const apply = process.argv.includes("--apply");

const banners = [
  { name: "Welcome Offer", rank: 1, imageLink: "https://placehold.co/1200x500/0a84ff/ffffff?text=Pure+Water+Delivered" },
  { name: "Fast Delivery", rank: 2, imageLink: "https://placehold.co/1200x500/00b894/ffffff?text=Fast+Delivery+in+30+Mins" },
  { name: "Bulk Discount", rank: 3, imageLink: "https://placehold.co/1200x500/fd9644/ffffff?text=Save+More+on+Bulk+Orders" },
];

const products = [
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 60, unitCostPrice: 80, securityMoney: 150, isWaterChilled: false, productCode: "BIS-20L-CAN" },
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 70, unitCostPrice: 90, securityMoney: 150, isWaterChilled: true, productCode: "BIS-20L-CAN-CLD" },
  { brandName: "Kinley", type: "Water Can", qtyInLiters: "20", unitPrice: 55, unitCostPrice: 75, securityMoney: 150, isWaterChilled: false, productCode: "KIN-20L-CAN" },
  { brandName: "Bisleri", type: "Water Bottle", qtyInLiters: "1", bottlesPerPack: 12, isInPack: true, unitPrice: 144, unitCostPrice: 180, productCode: "BIS-1L-PACK" },
];

(async () => {
  await mongoose.connect(config.DATABASE_URI);
  const locations = await Location.find({}, "name supplierId").lean();
  console.log(`DB: ${mongoose.connection.name} | locations: ${locations.length} | existing sliders: ${await Slider.countDocuments()}`);
  locations.forEach((l) => console.log(" -", l._id.toString(), l.name));
  console.log(`Would add ${banners.length} banners and ${products.length * locations.length} products.`);

  if (apply) {
    for (const b of banners) {
      if (!(await Slider.exists({ name: b.name, isDeleted: false }))) await Slider.create(b);
    }
    for (const l of locations) {
      for (const p of products) {
        const q = { locationId: l._id, productCode: p.productCode, isDeleted: false };
        if (!(await Product.exists(q))) {
          await Product.create({ ...p, supplierId: l.supplierId, locationId: l._id, imageLink: "https://placehold.co/400x400/png?text=" + encodeURIComponent(p.brandName) });
        }
      }
    }
    console.log("Applied.");
  } else {
    console.log("Dry run only. Re-run with --apply to write.");
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
