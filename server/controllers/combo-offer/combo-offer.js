const mongoose = require("mongoose");
const ComboOffer = require("../../models/combo-offer");
const Product = require("../../models/product");

exports.createComboOffer = async (request, response, next) => {
  try {
    //supplier aap se combo amount ayega --> pecentage backend pe calculate hoke store hoga
    // const { products, discount, discountLimit } = request.body;
    const { products, finalPrice } = request.body;
    const { locationId } = request.params;

    if (!mongoose.isValidObjectId(locationId)) {
      return response.status(400).send({ error: "LocationId not valid" });
    }

    // Validate products
    if (!Array.isArray(products) || products.length < 2) {
      return response
        .status(400)
        .send({ error: "Add at least two products to create an comboOffer" });
    }

    const productIds = products.map((p) => p.productId);
    const existingProducts = await Product.find({ _id: { $in: productIds } });

    if (existingProducts.length !== products.length) {
      return response
        .status(400)
        .send({ error: "One or More products are not availavle" });
    }

    const totalPrice = products.reduce((acc, cur) => {
      const product = existingProducts.find(
        (p) => p._id.toString() === cur.productId
      );
      return acc + product.unitPrice * cur.quantity;
    }, 0);

    console.log(totalPrice)
    const discountPercentage = Math.floor(
      ((totalPrice - finalPrice) / totalPrice) * 100
    );
    const discountPercentageRounded = Math.max(
      Math.floor(discountPercentage / 10) * 10,
      10
    );
    const discount = Math.floor((totalPrice * discountPercentageRounded) / 100);
    const discountLimit = Math.floor(
      totalPrice - (totalPrice * (100 - discountPercentageRounded)) / 100
    );

    const comboOffer = await ComboOffer.create({
      products: productIds.map((id, i) => ({
        product: id,
        quantity: products[i].quantity,
      })),
      discount,
      discountLimit,
      locationId,
    });

    return response.status(201).send({
      message: "New combo offer created successfully",
      data: comboOffer,
    });
  } catch (error) {
    console.log("Error at createComboOffers for a supplier => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create combo offers!",
      data: error,
    });
  }
};

exports.checkComboOffer = async (request, response, next) => {
  try {
    const { locationId, userId } = request.params;
    const { productId } = request.body;

    if (!mongoose.isValidObjectId(locationId)) {
      return response.status(400).send({ error: "LocationId not valid" });
    }

    const existingProduct = await Product.findOne({ _id: productId });

    if (!existingProduct) {
      return response.status(400).send({ error: "Product not available" });
    }

    const existingOrder = await Order.findOne({ userId });

    // Check if product is in a combo offer
    const availableComboOffers = await comboOffer.find({
      locationId,
      isAvailableForFirstOrder: true,
    });

    for (const comboOffer of availableComboOffers) {
      const productsInComboOffer = await Product.find({
        _id: { $in: comboOffer.products },
      });

      if (productsInComboOffer.some((p) => p._id.equals(productId))) {
        if (!existingOrder && comboOffer.isAvailableForFirstOrder) {
          return response.status(200).send({
            message: "Combo offer available for this order",
            data: comboOffer,
          });
        }
      }
    }
    return response.status(404).send({
      message: "Combo offer not available",
    });
  } catch (error) {
    next(error);
  }
};

exports.updateComboOffer = async (request, response, next) => {
  try {
    const comboOfferId = request.params.comboOfferId;
    const { products, finalPrice } = request.body;

    if (!mongoose.isValidObjectId(comboOfferId)) {
      return response.status(400).send({ error: "ComboOfferId not valid" });
    }

    const existingComboOffer = await ComboOffer.findById(comboOfferId);

    if (!existingComboOffer) {
      return response.status(400).send({ error: "Combo offer not available" });
    }

    const { locationId } = existingComboOffer;

    // Validate products
    if (!Array.isArray(products) || products.length < 2) {
      return response
        .status(400)
        .send({ error: "Add at least two products to create an comboOffer" });
    }

    const productIds = products.map((p) => p.productId);
    const existingProducts = await Product.find({ _id: { $in: productIds } });

    if (existingProducts.length !== products.length) {
      return response
        .status(400)
        .send({ error: "One or More products are not availavle" });
    }

    const totalPrice = products.reduce((acc, cur) => {
      const product = existingProducts.find(
        (p) => p._id.toString() === cur.productId
      );
      return acc + product.price * cur.quantity;
    }, 0);

    let discount = Math.floor(((totalPrice - finalPrice) / totalPrice) * 100);
    const discountLimit = totalPrice - finalPrice;

    discount = Math.floor(discount / 10) * 10;

    existingComboOffer.products = productIds;
    existingComboOffer.discount = discount;
    existingComboOffer.discountLimit = discountLimit;

    const updatedComboOffer = await existingComboOffer.save();

    return response.status(200).send({
      message: "Combo offer updated successfully",
      data: updatedComboOffer,
    });
  } catch (error) {
    console.log("Error at updateComboOffer => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update combo offer!",
      data: error,
    });
  }
};
