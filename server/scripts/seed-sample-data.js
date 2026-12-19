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
const RefferalPage = require("../models/refferalPage");
const ProductDescription = require("../models/productDescription");

const apply = process.argv.includes("--apply");

const banners = [
  { name: "Welcome Offer", rank: 1, image: "banner-welcome" },
  { name: "Fast Delivery", rank: 2, image: "banner-delivery" },
  { name: "Bulk Discount", rank: 3, image: "banner-bulk" },
];

const products = [
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 60, unitCostPrice: 80, securityMoney: 150, isWaterChilled: false, productCode: "BIS-20L-CAN", image: "product-can" },
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 70, unitCostPrice: 90, securityMoney: 150, isWaterChilled: true, productCode: "BIS-20L-CAN-CLD", image: "product-can-chilled" },
  { brandName: "Kinley", type: "Water Can", qtyInLiters: "20", unitPrice: 55, unitCostPrice: 75, securityMoney: 150, isWaterChilled: false, productCode: "KIN-20L-CAN", image: "product-can" },
  { brandName: "Bisleri", type: "Water Bottle", qtyInLiters: "1", bottlesPerPack: 12, isInPack: true, unitPrice: 144, unitCostPrice: 180, productCode: "BIS-1L-PACK", image: "product-bottle-pack" },
];

// Sample images are committed in server/assets/sample-images and served by GitHub,
// so push them before running with --apply
const imageUrl = (name) =>
  `https://raw.githubusercontent.com/Ranjeetda/ykneerbakend/main/server/assets/sample-images/${name}.jpg`;
// Only placeholders and earlier sample images get replaced, never a real photo
const isSample = (link = "") => link.startsWith("https://placehold.co/") || link.includes("/sample-images/");

(async () => {
  await mongoose.connect(config.DATABASE_URI);
  const locations = await Location.find({}, "name supplierId").lean();
  console.log(`DB: ${mongoose.connection.name} | locations: ${locations.length} | existing sliders: ${await Slider.countDocuments()}`);
  locations.forEach((l) => console.log(" -", l._id.toString(), l.name));
  console.log(`Would add ${banners.length} banners and ${products.length * locations.length} products.`);

  const referPage = await RefferalPage.findOne().lean();
  console.log("Refer and earn page:", referPage ? JSON.stringify(referPage) : "none");

  if (apply) {
    const refferalOfferImg = imageUrl("refer-earn");
    if (!referPage) {
      // Sample amounts (100 coins = Rs 10): set the real offer before launch
      await RefferalPage.create({ successfullRefferalCoins: 50, refferalCoinExchnageQuantity: 100, refferalCoinExchnagePrice: 10, refferalOfferImg });
    } else if (!referPage.refferalOfferImg || isSample(referPage.refferalOfferImg)) {
      await RefferalPage.updateOne({ _id: referPage._id }, { refferalOfferImg });
    }
    for (const { image, ...b } of banners) {
      const imageLink = imageUrl(image);
      const existing = await Slider.findOne({ name: b.name, isDeleted: false });
      if (!existing) await Slider.create({ ...b, imageLink });
      else if (isSample(existing.imageLink)) await Slider.updateOne({ _id: existing._id }, { imageLink });
    }
    for (const l of locations) {
      for (const { image, ...p } of products) {
        const imageLink = imageUrl(image);
        const q = { locationId: l._id, productCode: p.productCode, isDeleted: false };
        let product = await Product.findOne(q);
        if (!product) {
          product = await Product.create({ ...p, supplierId: l.supplierId, locationId: l._id, imageLink });
        } else if (isSample(product.imageLink)) {
          await Product.updateOne({ _id: product._id }, { imageLink });
        }
        if (!(await ProductDescription.exists({ productId: product._id, isDeleted: false }))) {
          const unit = p.isInPack ? `Pack of ${p.bottlesPerPack} x ${p.qtyInLiters} L bottles` : `${p.qtyInLiters} L can`;
          const title = `${p.brandName} ${p.type}`;
          await ProductDescription.create({
            productId: product._id,
            productTitle: title,
            data: {
              Unit: unit,
              "Product Description": `${title}, ${unit}${p.isWaterChilled ? ", delivered chilled" : ""}.`,
              Features: "Delivered to your address",
              Disclaimer: "Please check the seal before accepting delivery.",
            },
          });
        }
      }
    }
    console.log("Applied.");
  } else {
    console.log("Dry run only. Re-run with --apply to write.");
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
