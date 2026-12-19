/**
 * Adds sample banner sliders, products, offer zone banners, an event popup and testimonials.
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
const ValueOrderSlider = require("../models/value-offer-slider");
const Event = require("../models/event");
const TestimonialNew = require("../models/testimonial-new");

const apply = process.argv.includes("--apply");

const banners = [
  { name: "Welcome Offer", rank: 1, image: "banner-welcome" },
  { name: "Fast Delivery", rank: 2, image: "banner-delivery" },
  { name: "Bulk Discount", rank: 3, image: "banner-bulk" },
  { name: "Wallet Cashback", rank: 4, image: "banner-wallet" },
  { name: "Refer and Earn", rank: 5, image: "banner-refer" },
  { name: "Chilled Water", rank: 6, image: "banner-chilled" },
  { name: "Return Empty Jars", rank: 7, image: "banner-empty-jar" },
];

const products = [
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 60, unitCostPrice: 80, securityMoney: 150, isWaterChilled: false, productCode: "BIS-20L-CAN", image: "product-can" },
  { brandName: "Bisleri", type: "Water Can", qtyInLiters: "20", unitPrice: 70, unitCostPrice: 90, securityMoney: 150, isWaterChilled: true, productCode: "BIS-20L-CAN-CLD", image: "product-can-chilled" },
  { brandName: "Kinley", type: "Water Can", qtyInLiters: "20", unitPrice: 55, unitCostPrice: 75, securityMoney: 150, isWaterChilled: false, productCode: "KIN-20L-CAN", image: "product-can" },
  { brandName: "YKNeer", type: "Water Jar", qtyInLiters: "20", unitPrice: 50, unitCostPrice: 70, securityMoney: 150, isWaterChilled: false, productCode: "YKN-20L-JAR", image: "product-jar-single" },
  { brandName: "YKNeer", type: "Empty Jar", qtyInLiters: "20", unitPrice: 150, unitCostPrice: 150, productCode: "YKN-20L-EMPTY", image: "product-jar-empty" },
  { brandName: "YKNeer", type: "Water Bottle", qtyInLiters: "1", unitPrice: 15, unitCostPrice: 20, productCode: "YKN-1L-BOTTLE", image: "product-bottle-single" },
  { brandName: "Bisleri", type: "Water Bottle", qtyInLiters: "1", bottlesPerPack: 12, isInPack: true, unitPrice: 144, unitCostPrice: 180, productCode: "BIS-1L-PACK", image: "product-bottle-pack" },
];

// Offer Zone banners, added for every location
const offerZone = [
  { name: "Buy 5 Cans, Save More", rank: 1, image: "banner-bulk" },
  { name: "First Order Offer", rank: 2, image: "banner-welcome" },
  { name: "Weekly Jar Plan", rank: 3, image: "banner-subscribe" },
  { name: "Wallet Cashback", rank: 4, image: "banner-wallet" },
  { name: "Chilled Water Special", rank: 5, image: "banner-chilled" },
];

// Popup shown on the home page until endDateTime (one year from the run)
const event = {
  eventCode: "WELCOME50",
  title: "Welcome Bonus",
  description: "Add money to your wallet and get Rs 50 extra.",
  eventType: "WALLET",
  rewardType: "BALANCE",
  rewardAmount: 50,
  orderAmount: 500,
  image: "refer-earn",
};

// Sample reviews: replace with real customer reviews before launch
const testimonials = [
  { name: "Rohit Sharma", rank: 1, avatar: "avatar-1", rating: 5, reviewDate: "05/11/2026", reviewText: "Water can reached in 30 minutes. Very reliable service." },
  { name: "Priya Das", rank: 2, avatar: "avatar-2", rating: 5, reviewDate: "12/11/2026", reviewText: "Chilled cans are really cold and the delivery boy is polite." },
  { name: "Amit Ghosh", rank: 3, avatar: "avatar-3", rating: 4, reviewDate: "21/11/2026", reviewText: "Good prices and easy wallet payment. Will order again." },
  { name: "Sneha Roy", rank: 4, avatar: "avatar-4", rating: 5, reviewDate: "02/12/2026", reviewText: "Refer and earn coins are a nice bonus. Great app!" },
  { name: "Suman Paul", rank: 5, avatar: "avatar-5", rating: 4, reviewDate: "09/12/2026", reviewText: "Easy to reorder every week. Cans are always sealed." },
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
  console.log(`Existing offer zone: ${await ValueOrderSlider.countDocuments({ isDeleted: false })} | events: ${await Event.countDocuments()} | testimonials: ${await TestimonialNew.countDocuments({ isDeleted: false })}`);
  console.log(`Would add ${offerZone.length * locations.length} offer zone banners, ${testimonials.length} testimonials, 1 event, ${banners.length} banners and ${products.length * locations.length} products.`);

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
      for (const { image, ...o } of offerZone) {
        const imageLink = imageUrl(image);
        const existing = await ValueOrderSlider.findOne({ locationId: l._id, name: o.name, isDeleted: false });
        if (!existing) await ValueOrderSlider.create({ ...o, locationId: l._id, imageLink });
        else if (isSample(existing.imageLink)) await ValueOrderSlider.updateOne({ _id: existing._id }, { imageLink });
      }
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
          const unit = p.isInPack ? `Pack of ${p.bottlesPerPack} x ${p.qtyInLiters} L bottles` : p.type === "Empty Jar" ? `${p.qtyInLiters} L empty jar` : p.type === "Water Bottle" ? `${p.qtyInLiters} L bottle` : `${p.qtyInLiters} L can`;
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
    const { image: eventImage, ...ev } = event;
    const oneYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    const existingEvent = await Event.findOne({ eventCode: ev.eventCode });
    if (!existingEvent) {
      await Event.create({ ...ev, imageLink: imageUrl(eventImage), startDateTime: new Date(), endDateTime: oneYear });
    } else if (!existingEvent.isActive || existingEvent.endDateTime < new Date()) {
      await Event.updateOne({ _id: existingEvent._id }, { isActive: true, endDateTime: oneYear });
    }
    for (const t of testimonials) {
      const { avatar, ...rest } = t;
      const profileImgLink = imageUrl(avatar);
      const existingT = await TestimonialNew.findOne({ name: t.name, isDeleted: false });
      if (!existingT) await TestimonialNew.create({ ...rest, profileImgLink });
      else if (isSample(existingT.profileImgLink)) await TestimonialNew.updateOne({ _id: existingT._id }, { profileImgLink });
    }
    console.log("Applied.");
  } else {
    console.log("Dry run only. Re-run with --apply to write.");
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
