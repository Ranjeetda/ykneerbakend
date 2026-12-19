/**
 * Fills an EXISTING test account with sample data so the customer app can be checked.
 *   node server/scripts/seed-test-user.js <phone>            -> dry run (read-only)
 *   node server/scripts/seed-test-user.js <phone> --apply    -> writes to the DB
 * Only fills what is missing, so it is safe to run again. Run seed-sample-data.js first.
 */
const mongoose = require("mongoose");
const config = require("../configs/config");
const M = (name) => require(`../models/${name}`);

const phone = process.argv[2];
const apply = process.argv.includes("--apply");
const DAY = 24 * 60 * 60 * 1000;

(async () => {
  if (!/^\d{10}$/.test(phone || "")) throw new Error("Pass a 10 digit phone number");
  await mongoose.connect(config.DATABASE_URI);
  const User = M("user"), Cart = M("cart"), Location = M("location"), Order = M("order");
  const user = await User.findOne({ phone });
  if (!user) throw new Error("User not found");
  const location = await Location.findById(user.currentLocation).lean();
  if (!location) throw new Error("User has no location");
  const products = await M("product").find({ locationId: location._id, isDeleted: false, type: { $in: ["Water Can", "Water Bottle"] } }).limit(2).lean();
  console.log(`user ${user._id} | location ${location.name} | products ${products.length}`);
  if (!apply) return console.log("Dry run only. Re-run with --apply to write.");

  const ensure = async (model, filter, doc) => {
    if (!(await model.exists(filter))) await model.create({ ...filter, ...doc });
  };

  if (!user.addresses.length) {
    user.addresses.push({
      _id: new mongoose.Types.ObjectId(), name: user.name, phoneNo: phone, houseNumber: "12A", floor: "2",
      isLiftAvailable: true, deliveryFloor: 2, landmark: "Near City Park", street: "Station Road",
      city: "Kishanganj", state: "Bihar", pincode: 855107,
      latitude: location.latitude, longitude: location.longitude, addressType: "Home",
    });
    if (location.name !== "YKNeer Kishanganj") Object.assign(user.addresses[0], { city: location.name.replace("YKNeer ", "") });
  }
  if (!user.email) user.email = "test.user@ykneer.example";
  if (!user.wallet) user.wallet = 500;
  await user.save();

  const cart = await Cart.findById(user.cart);
  if (cart && !cart.cartProducts.length) {
    cart.cartProducts = products.map((p, i) => ({ cartProductId: p._id, cartProductQty: i + 1 }));
    await cart.save();
  }

  const address = user.addresses[0];
  const orders = [
    ["1001", "DELIVERED", "WALLET", "COMPLETED", 7, "09:00 AM", "11:00 AM"],
    ["1002", "DELIVERED", "UPI", "COMPLETED", 3, "05:00 PM", "07:00 PM"],
    ["1003", "RECEIVED", "COD", "PENDING", 0, "09:00 AM", "11:00 AM"],
    ["1004", "CANCELLED", "COD", "FAILED", 12, "01:00 PM", "03:00 PM"],
  ];
  const lines = products.map((p, i) => ({ productId: p._id, productQty: i + 1, unitPrice: p.unitPrice, totalPrice: p.unitPrice * (i + 1), floorCharges: 0 }));
  const qty = lines.reduce((a, l) => a + l.productQty, 0);
  const amount = lines.reduce((a, l) => a + l.totalPrice, 0);
  for (const [no, status, paymentType, paymentStatus, daysAgo, start, end] of orders) {
    const orderId = `TEST-${phone.slice(-4)}-${no}`;
    if (await Order.exists({ orderId })) continue;
    const when = new Date(Date.now() - daysAgo * DAY);
    const a = address.toObject ? address.toObject() : address;
    await Order.create({
      orderId, status, paymentType, paymentStatus, userId: user._id, locationId: location._id, supplierId: location.supplierId,
      products: lines, totalProductQuantity: qty, orderAmount: amount, paymentAmount: amount, finalPaymentAmount: amount,
      slot: `${start} to ${end}`, timeslotStart: start, timeslotEnd: end,
      orderDateAndTime: when, createdAt: when, deliveryTime: status === "DELIVERED" ? when : undefined,
      cancellationReason: status === "CANCELLED" ? "Changed my mind" : undefined,
      cancelledBy: status === "CANCELLED" ? "USER" : undefined,
      deliveryAddress: { ...a, _id: String(a._id), country: "India" },
    });
  }

  const History = M("transaction-history");
  for (const [amt, description, transactionAction, type] of [
    [1000, "Money added to wallet", "CREDIT", "UPI"],
    [280, "Paid for order 1001", "DEBIT", "WALLET"],
    [220, "Paid for order 1002", "DEBIT", "WALLET"],
  ]) {
    await ensure(History, { userId: user._id, description }, { amount: amt, transactionAction, type, locationId: location._id });
  }

  const expiryDate = new Date(Date.now() + 365 * DAY);
  await ensure(M("coupon"), { userId: user._id, couponCode: "TEST10" }, { description: "10% off, up to Rs 50", couponType: "PERCENT", discountPercent: 10, maxDiscount: 50, minOrderAmount: 100, onlyForFirstOrder: false, expiryDate });
  await ensure(M("coupon"), { userId: user._id, couponCode: "FLAT30" }, { description: "Flat Rs 30 off", couponType: "AMOUNT", discountAmount: 30, minOrderAmount: 150, onlyForFirstOrder: false, expiryDate });

  for (const [title, body] of [
    ["Welcome to YKNeer", "Order your first water can today."],
    ["Wallet credited", "Rs 500 test balance is in your wallet."],
    ["Order received", "Your latest order has been received."],
  ]) {
    await ensure(M("notification"), { identifier: user._id, title }, { body, notificationType: "USER" });
  }
  for (const [popUpType, title, description] of [
    ["TRANSACTION", "Wallet credited", "Rs 500 was added to your wallet."],
    ["RATING", "Rate your last order", "How was your delivery?"],
  ]) {
    await ensure(M("pop-up"), { entityId: user._id, popUpType }, { title, description, entityType: "USER", locationCode: location.locationCode });
  }

  // Location settings the cart and checkout screens read
  if (!location.slots.length) {
    await Location.updateOne({ _id: location._id }, { slots: [
      { slotName: "Morning", startTime: "09:00 AM", endTime: "11:00 AM" },
      { slotName: "Afternoon", startTime: "01:00 PM", endTime: "03:00 PM" },
      { slotName: "Evening", startTime: "05:00 PM", endTime: "07:00 PM" },
    ] });
  }
  await ensure(M("payment-methods"), { locationId: location._id }, { paymentTypes: ["COD", "UPI"], selectedPaymentTypes: "COD" });

  // Placeholder policy text: replace before launch
  for (const [model, policy] of [
    ["cancellationPolicy", "Sample policy: orders can be cancelled before they are out for delivery."],
    ["can-return-policy", "Sample policy: return empty cans in good condition to the delivery person."],
  ]) {
    if (!(await M(model).exists({}))) await M(model).create(model === "can-return-policy" ? { policy, locationId: location._id } : { policy });
  }
  console.log("Applied.");
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
