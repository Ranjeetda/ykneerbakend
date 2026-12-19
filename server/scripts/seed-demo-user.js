/**
 * Fills ONE user (--phone=..., default 9999900000; created if missing) with dummy cart, wallet, coins,
 * notifications, popups, an app review, referral code, order history and coupons, so every per-user API returns data.
 * Only the phone you pass is touched; wallet/coins are raised to the dummy
 * values only if lower, and the password is never changed.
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
const Coupon = require("../models/coupon");
const RechargeWalletCoupon = require("../models/recharge-wallet-coupon");

const apply = process.argv.includes("--apply");
// Pass --phone=9116450742 to fill an existing account (or create it if missing)
const phoneArg = process.argv.find((a) => a.startsWith("--phone="));
const DEMO_PHONE = phoneArg ? phoneArg.split("=")[1] : "9999900000";
const tag = DEMO_PHONE.slice(-4);

(async () => {
  await mongoose.connect(config.DATABASE_URI);
  const location = await Location.findOne({}).lean();
  if (!location) throw new Error("No location found: run seed-sample-data.js first");
  const products = await Product.find({ locationId: location._id, isDeleted: false }).limit(2).lean();
  let user = await User.findOne({ phone: { $in: [DEMO_PHONE, "+91" + DEMO_PHONE, "91" + DEMO_PHONE] } });
  console.log(`DB: ${mongoose.connection.name} | location: ${location.name} | products: ${products.length} | demo user: ${user ? user._id : "none"}`);
  if (!apply) {
    console.log("Dry run only. Re-run with --apply to write.");
    return;
  }

  const address = {
    _id: new mongoose.Types.ObjectId(),
    name: "Demo User", phoneNo: DEMO_PHONE, houseNumber: "12A", floor: "2",
    isLiftAvailable: true, deliveryFloor: 2, landmark: "Near City Park", street: "Park Street",
    city: "Kolkata", state: "West Bengal", pincode: 700016,
    latitude: "22.5726", longitude: "88.3639", addressType: "Home",
  };
  const cartProducts = products.map((p, i) => ({ cartProductId: p._id, cartProductQty: i + 1 }));
  if (user) {
    // Existing account: only fill what is missing
    const set = {};
    if ((user.wallet || 0) < 500) set.wallet = 500;
    if ((user.coin || 0) < 150) set.coin = 150;
    if (!user.currentLocation) { set.currentLocation = location._id; set.previousLocation = [location._id]; }
    if (!user.addresses || !user.addresses.length) set.addresses = [address];
    if (!user.cart) {
      set.cart = (await Cart.create({ cartProducts }))._id;
    } else {
      const c = await Cart.findById(user.cart);
      if (c && !c.cartProducts.length) await Cart.updateOne({ _id: c._id }, { cartProducts });
      else if (!c) set.cart = (await Cart.create({ cartProducts }))._id;
    }
    if (Object.keys(set).length) await User.updateOne({ _id: user._id }, { $set: set });
    user = await User.findById(user._id);
  } else {
    const cart = await Cart.create({ cartProducts });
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
      addresses: [address],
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
  const addr = user.addresses[0];
  const orders = [
    { orderId: `DEMO-${tag}-1001`, status: "DELIVERED", paymentType: "WALLET", paymentStatus: "COMPLETED", daysAgo: 7, slot: "9 AM - 11 AM", timeslotStart: "09:00", timeslotEnd: "11:00" },
    { orderId: `DEMO-${tag}-1002`, status: "DELIVERED", paymentType: "UPI", paymentStatus: "COMPLETED", daysAgo: 3, slot: "5 PM - 7 PM", timeslotStart: "17:00", timeslotEnd: "19:00" },
    { orderId: `DEMO-${tag}-1003`, status: "RECEIVED", paymentType: "COD", paymentStatus: "PENDING", daysAgo: 0, slot: "9 AM - 11 AM", timeslotStart: "09:00", timeslotEnd: "11:00" },
    { orderId: `DEMO-${tag}-1004`, status: "CANCELLED", paymentType: "COD", paymentStatus: "FAILED", daysAgo: 12, slot: "1 PM - 3 PM", timeslotStart: "13:00", timeslotEnd: "15:00", cancellationReason: "Changed my mind", cancelledBy: "USER" },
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
      deliveryAddress: { _id: String(addr._id), name: addr.name, phoneNo: addr.phoneNo, houseNumber: addr.houseNumber, floor: addr.floor,
        isLiftAvailable: addr.isLiftAvailable, deliveryFloor: addr.deliveryFloor, landmark: addr.landmark, street: addr.street,
        city: addr.city, state: addr.state, country: "India", pincode: addr.pincode, latitude: addr.latitude, longitude: addr.longitude, addressType: addr.addressType },
    });
  }
  // GET /coupons/{id}/getAllCoupons (only unused, unexpired coupons are listed)
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const coupons = [
    { couponCode: "TEST10", description: "10% off, up to Rs 50", couponType: "PERCENT", discountPercent: 10, maxDiscount: 50, minOrderAmount: 100 },
    { couponCode: "FLAT30", description: "Flat Rs 30 off on orders above Rs 200", couponType: "AMOUNT", discountAmount: 30, minOrderAmount: 200 },
    { couponCode: "SAVE50", description: "Flat Rs 50 off on orders above Rs 500", couponType: "AMOUNT", discountAmount: 50, minOrderAmount: 500 },
    { couponCode: "WELCOME20", description: "20% off your first order, up to Rs 100", couponType: "PERCENT", discountPercent: 20, maxDiscount: 100, minOrderAmount: 0 },
  ];
  for (const c of coupons) {
    if (!(await Coupon.exists({ userId: user._id, couponCode: c.couponCode, isDeleted: false }))) {
      await Coupon.create({ ...c, userId: user._id, onlyForFirstOrder: false, expiryDate: nextYear });
    }
  }
  // GET /coupons/fetch-wallet-coupon (same list for every user)
  const walletCoupons = [
    { couponName: "Add Rs 100", amount: 100, getExtraMoney: 10, description: "Get Rs 10 extra" },
    { couponName: "Add Rs 200", amount: 200, getExtraMoney: 25, description: "Get Rs 25 extra" },
    { couponName: "Add Rs 500", amount: 500, getExtraMoney: 75, description: "Get Rs 75 extra" },
    { couponName: "Add Rs 1000", amount: 1000, getExtraMoney: 200, description: "Get Rs 200 extra" },
  ];
  for (const w of walletCoupons) {
    if (!(await RechargeWalletCoupon.exists({ amount: w.amount, isDeleted: false }))) await RechargeWalletCoupon.create(w);
  }
  console.log(`Applied. Demo user id: ${user._id} cart: ${user.cart}`);
})().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => mongoose.disconnect());
