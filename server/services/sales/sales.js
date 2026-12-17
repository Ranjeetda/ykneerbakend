const OrderModel = require("../../models/order");

exports.salesByCategoryAndQuantity = async (createdAt) => {
  const sales = await OrderModel.find({ createdAt: createdAt })
    .populate(
      "products.productId",
      "type bottlesPerPack qtyInLiters isDispenser isDispenserAutomatic isInPack"
    )
    .select("products");

  let totalItemSold = 0;

  const WaterBottle = {
    WithoutPack: {
      "1L": {
        sales: 0,
        percentage: 0,
      },
      "1.5L": {
        sales: 0,
        percentage: 0,
      },
      "2L": {
        sales: 0,
        percentage: 0,
      },
      "2.5L": {
        sales: 0,
        percentage: 0,
      },
      "250ml": {
        sales: 0,
        percentage: 0,
      },
      "300ml": {
        sales: 0,
        percentage: 0,
      },
      "350ml": {
        sales: 0,
        percentage: 0,
      },
      "500ml": {
        sales: 0,
        percentage: 0,
      },
      "750ml": {
        sales: 0,
        percentage: 0,
      },
    },
    InPack: {
      "1L": {
        sales: 0,
        percentage: 0,
      },
      "1.5L": {
        sales: 0,
        percentage: 0,
      },
      "2L": {
        sales: 0,
        percentage: 0,
      },
      "2.5L": {
        sales: 0,
        percentage: 0,
      },
      "250ml": {
        sales: 0,
        percentage: 0,
      },
      "300ml": {
        sales: 0,
        percentage: 0,
      },
      "350ml": {
        sales: 0,
        percentage: 0,
      },
      "500ml": {
        sales: 0,
        percentage: 0,
      },
      "750ml": {
        sales: 0,
        percentage: 0,
      },
    },
  };
  const ThermalCan = {
    5: {
      sales: 0,
      percentage: 0,
    },
    10: {
      sales: 0,
      percentage: 0,
    },
    15: {
      sales: 0,
      percentage: 0,
    },
    20: {
      sales: 0,
      percentage: 0,
    },
    25: {
      sales: 0,
      percentage: 0,
    },
    30: {
      sales: 0,
      percentage: 0,
    },
  };
  const WaterCan = {
    5: {
      sales: 0,
      percentage: 0,
    },
    10: {
      sales: 0,
      percentage: 0,
    },
    15: {
      sales: 0,
      percentage: 0,
    },
    20: {
      sales: 0,
      percentage: 0,
    },
    25: {
      sales: 0,
      percentage: 0,
    },
    30: {
      sales: 0,
      percentage: 0,
    },
  };

  const Dispenser = {
    Manual: {
      sales: 0,
      percentage: 0,
    },
    Automatic: {
      sales: 0,
      percentage: 0,
    },
  };

  const Others = {
    sales: 0,
    percentage: 0,
  };

  for (let i = 0; i < sales.length; i++) {
    for (let j = 0; j < sales[i].products.length; j++) {
      const product = sales[i].products[j];
      const quantity = product.productQty;
      totalItemSold += quantity;
      if (product.productId.type === "Water Bottle") {
        if (product.productId.isInPack != null) {
          if (product.productId.isInPack === true) {
            const productQty = product.productId.qtyInLiters;
            WaterBottle.InPack[productQty].sales += quantity;
          } else if (product.productId.isInPack === false) {
            const productQty = product.productId.qtyInLiters;

            WaterBottle.WithoutPack[productQty].sales += quantity;
          }
        }
      } else if (product.productId.type === "Water Can") {
        const productQty = product.productId.qtyInLiters;
        WaterCan[productQty].sales += quantity;
      } else if (product.productId.type === "Thermal Can") {
        const productQty = product.productId.qtyInLiters;
        ThermalCan[productQty].sales += quantity;
      } else if (product.productId.type === "Dispenser") {
        if (product.productId.isDispenserAutomatic === true) {
          Dispenser.Automatic.sales += quantity;
        } else {
          Dispenser.Manual.sales += quantity;
        }
      } else {
        Others.sales += quantity;
      }
    }
  }

  if (totalItemSold > 0) {
    for (let key in WaterBottle.InPack) {
      WaterBottle.InPack[key].percentage = (
        (WaterBottle.InPack[key].sales / totalItemSold) *
        100
      ).toFixed(2);
    }
    for (let key in WaterBottle.WithoutPack) {
      WaterBottle.WithoutPack[key].percentage = (
        (WaterBottle.WithoutPack[key].sales / totalItemSold) *
        100
      ).toFixed(2);
    }
    for (let key in ThermalCan) {
      ThermalCan[key].percentage = (
        (ThermalCan[key].sales / totalItemSold) *
        100
      ).toFixed(2);
    }
    for (let key in WaterCan) {
      WaterCan[key].percentage = (
        (WaterCan[key].sales / totalItemSold) *
        100
      ).toFixed(2);
    }
    Dispenser.Manual.percentage = (
      (Dispenser.Manual.sales / totalItemSold) *
      100
    ).toFixed(2);
    Dispenser.Automatic.percentage = (
      (Dispenser.Automatic.sales / totalItemSold) *
      100
    ).toFixed(2);

    Others.percentage = ((Others.sales / totalItemSold) * 100).toFixed(2);
  }

  const obj = {
    "Water Bottle": WaterBottle,
    "Water Can": WaterCan,
    "Thermal Can": ThermalCan,
    Dispenser: Dispenser,
    Others: Others,
    TotalItemSold: totalItemSold,
  };

  return obj;
};
