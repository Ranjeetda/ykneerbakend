/**
 * Creates ONE demo user (phone 9999900000) with dummy cart, wallet, coins,
 * notifications, popups, an app review, referral code and order history, so every per-user API returns data.
 * Real users are never changed.
 *   node server/scripts/seed-demo-user.js            -> dry run (read-only)
 *   node server/scripts/seed-demo-user.js --apply    -> writes to the DB
 * Uses .env.development unless NODE_ENV=production.
 */
const mongoose = require("mongoose");
const config = require("../configs/config");
const User = require("../models/user");
const Cart = require("../models/cart");
const Location = require("../models/location");
const Product = require("../models/product");
const Notification = require("../models/notification");
const PopUp = require("../models/pop-up");
const AppReview = require("../models/app-review");
const AppUpdate = require("../models/app-update");
const Referral = require("../models/referral");
const Order = require("../models/order");

const apply = process.argv.includes("--apply");
const DEMO_PHONE = "9999900000";

(async () => {
  await mongoose.connect(config.DATABASE_URI);
  const location = await Location.findOne({}).lean();
  if (!location) throw new Error("No location found: run seed-sample-data.js first");
  const products = await Product.find({ locationId: location._id, isDeleted: false }).limit(2).lean();
  let user = await User.findOne({ phone: DEMO_PHONE });
  console.log(`DB: ${mongoose.connection.name} | location: ${location.name} | products: ${products.length} | demo user: ${user ? user._id : "none"}`);
  if (!apply) {
    console.log("Dry run only. Re-run with --apply to write.");
    return;
  }

  if (!user) {
    const cart = await Cart.create({
      cartProducts: products.map((p, i) => ({ cartProductId: p._id, cartProductQty: i + 1 })),
    });
    user = await User.create({
      name: "Demo User",
      email: "demo@ykneer.example",
      phone: DEMO_PHONE,
      isPhoneVerified: true,
      wallet: 500,
      coin: 150,
      cart: cart._id,
      currentLocation: location._id,
      previousLocation: [location._id],
      addresses: [{
        _id: new mongoose.Types.ObjectId(),
        name: "Demo User", phoneNo: DEMO_PHONE, houseNumber: "12A", floor: "2",
        isLiftAvailable: true, deliveryFloor: 2, landmark: "Near City Park", street: "Park Street",
        city: "Kolkata", state: "West Bengal", pincode: 700016,
        latitude: "22.5726", longitude: "88.3639", addressType: "Home",
      }],
    });
  }

  const notes = [
    { title: "Welcome to YKNeer", body: "Your first can is on us. Order now!" },
    { title: "Wallet credited", body: "Rs 500 demo balance added to your wallet." },
    { title: "Refer and earn", body: "Invite friends and earn 50 coins on each joining." },
  ];
  for (const n of notes) {
    if (!(await Notification.exists({ title: n.title, identifier: user._id }))) {
      await Notification.create({ ...n, notificationType: "USER", identifier: user._id });
    }
  }
  const popups = [
    { popUpType: "TRANSACTION", title: "Wallet credited", description: "Rs 500 was added to your wallet." },
    { popUpType: "RATING", title: "Rate your last order", description: "How was your delivery?" },
  ];
  for (const p of popups) {
    if (!(await PopUp.exists({ entityId: user._id, popUpType: p.popUpType }))) {
      await PopUp.create({ ...p, entityId: user._id, entityType: "USER", locationCode: location.locationCode });
    }
  }
  if (!(await AppReview.exists({ entityId: user._id }))) {
    await AppReview.create({ entityId: user._id, entityType: "USER", ratings: 5, remarks: "Great service (demo)" });
  }
  // Needed by GET /app-update; versions are low so no update prompt appears
  for (const name of ["CUSTOMER"]) {
    if (!(await AppUpdate.exists({ name }))) {
      await AppUpdate.create({ name, latestVersion: "1.0.0", necessaryVersion: "1.0.0", isNecessary: false });
    }
  }
  // GET /users/{id}/referralCode (referrals starts at 5; refCount = referrals - 5)
  if (!(await Referral.exists({ userId: user._id }))) {
    await Referral.create({ userId: user._id, referralCode: "DEMO1234", referrals: 8 });
  }
  // GET /orders/{orderId} and /orders/filter/user/{id}
  const address = user.addresses[0];
  const orders = [
    { orderId: "DEMO-1001", status: "DELIVERED", paymentType: "WALLET", paymentStatus: "COMPLETED", daysAgo: 7, slot: "9 AM - 11 AM", timeslotStart: "09:00", timeslotEnd: "11:00" },
    { orderId: "DEMO-1002", status: "DELIVERED", paymentType: "UPI", paymentStatus: "COMPLETED", daysAgo: 3, slot: "5 PM - 7 PM", timeslotStart: "17:00", timeslotEnd: "19:00" },
    { orderId: "DEMO-1003", status: "RECEIVED", paymentType: "COD", paymentStatus: "PENDING", daysAgo: 0, slot: "9 AM - 11 AM", timeslotStart: "09:00", timeslotEnd: "11:00" },
    { orderId: "DEMO-1004", status: "CANCELLED", paymentType: "COD", paymentStatus: "FAILED", daysAgo: 12, slot: "1 PM - 3 PM", timeslotStart: "13:00", timeslotEnd: "15:00", cancellationReason: "Changed my mind", cancelledBy: "USER" },
  ];
  for (const o of orders) {
    if (await Order.exists({ orderId: o.orderId })) continue;
    const lines = products.map((p, i) => ({ productId: p._id, productQty: i + 1, unitPrice: p.unitPrice, totalPrice: p.unitPrice * (i + 1), floorCharges: 0 }));
    const qty = lines.reduce((a, l) => a + l.productQty, 0);
    const amount = lines.reduce((a, l) => a + l.totalPrice, 0);
    const { daysAgo, ...rest } = o;
    const when = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    await Order.create({
      ...rest, userId: user._id, locationId: location._id, supplierId: location.supplierId,
      products: lines, totalProductQuantity: qty, orderAmount: amount, paymentAmount: amount, finalPaymentAmount: amount,
      orderDateAndTime: when, deliveryTime: o.status === "DELIVERED" ? when : undefined, createdAt: when,
      deliveryAddress: { _id: String(address._id), name: address.name, phoneNo: address.phoneNo, houseNumber: address.houseNumber, floor: address.floor,
        isLiftAvailable: address.isLiftAvailable, deliveryFloor: address.deliveryFloor, landmark: address.landmark, street: address.street,
        city: address.city, state: address.state, country: "India", pincode: address.pincode, latitude: address.latitude, longitude: address.longitude, addressType: address.addressType },
    });
  }
  console.log(`Applied. Demo user id: ${user._id} cart: ${user.cart}`);
})().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => mongoose.disconnect());
