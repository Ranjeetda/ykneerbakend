const ImageModel = require("../../models/image");

module.exports.addImage = async (request, response, next) => {
  try {
    const { productCode, imageLink } = request.body;

    const productAdded = await ImageModel.create({ productCode, imageLink });

    if (!productAdded) {
      return response.status(500).json({
        success: false,
        message: "Failed to create product!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Product added Successfully!",
      data: productAdded,
    });
  } catch (error) {
    console.log("Error at addProduct in Image/image => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add product!",
      data: error,
    });
  }
};

module.exports.getProductCode = async (
  brandName,
  type,
  qtyInLiters,
  isWaterChilled,
  isInPack,
  isGeneralProduct,
  isDispenser,
  isDispenserAutomatic,
  response
) => {
  try {
    let productCode = "";

    // for general category products
    if (isGeneralProduct) {
      return "GENERAL";
    }

    // for dispenser category products
    if (isDispenser) {
      productCode += "DIS-";
      if (isDispenserAutomatic) {
        productCode += "AUTO";
      } else {
        productCode += "JAR";
      }

      return productCode;
    }

    // for can category products
    if (type === "Water Can") {
      if (isWaterChilled) {
        if (brandName === "AquaFina") {
          productCode = "AQUA-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Bailley") {
          productCode = "BAIL-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Bisleri") {
          productCode = "BIS-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Bonaqua") {
          productCode = "BON-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Himalayan") {
          productCode = "HIM-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Kinley") {
          productCode = "KIN-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Rail Neer") {
          productCode = "RN-" + qtyInLiters + "L-CAN-CLD";
        } else if (brandName === "Aceno") {
          productCode = "ACENO-" + qtyInLiters + "L-CAN-CLD";
        }
        else if (brandName === "Aqua Diamond") {
          productCode = "AD-" + qtyInLiters + "L-CAN-CLD";
        }
        else if (brandName === "Bizaree") {
          productCode = "BIZ-" + qtyInLiters + "L-CAN-CLD";
        }
        else if (brandName === "Kc Das") {
          productCode = "KC-" + qtyInLiters + "L-CAN-CLD";
        }
        else if (brandName === "Mother Dairy") {
          productCode = "MD-" + qtyInLiters + "L-CAN-CLD";
        } else {
          productCode = "CUSTOM-" + qtyInLiters + "L-CAN-CLD";
        }
      } else {
        if (brandName === "AquaFina") {
          productCode = "AQUA-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Bailley") {
          productCode = "BAIL-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Bisleri") {
          productCode = "BIS-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Bonaqua") {
          productCode = "BON-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Himalayan") {
          productCode = "HIM-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Kinley") {
          productCode = "KIN-" + qtyInLiters + "L-CAN-STD";
        } else if (brandName === "Rail Neer") {
          productCode = "RN-" + qtyInLiters + "L-CAN-STD";
        }else if (brandName === "Aceno") {
          productCode = "ACENO-" + qtyInLiters + "L-CAN-STD";
        }
        else if (brandName === "Aqua Diamond") {
          productCode = "AD-" + qtyInLiters + "L-CAN-STD";
        }
        else if (brandName === "Bizaree") {
          productCode = "BIZ-" + qtyInLiters + "L-CAN-STD";
        }
        else if (brandName === "Kc Das") {
          productCode = "KC-" + qtyInLiters + "L-CAN-STD";
        }
        else if (brandName === "Mother Dairy") {
          productCode = "MD-" + qtyInLiters + "L-CAN-STD";
        } else {
          productCode = "CUSTOM-" + qtyInLiters + "L-CAN-STD";
        }
      }
    }

    if (type === "Water Bottle") {
      if (isInPack) {
        if (brandName === "AquaFina") {
          productCode = "AQUA-PACK-BTL";
        } else if (brandName === "Bailley") {
          productCode = "BAIL-PACK-BTL";
        } else if (brandName === "Bisleri") {
          productCode = "BIS-PACK-BTL";
        } else if (brandName === "Bonaqua") {
          productCode = "BON-PACK-BTL";
        } else if (brandName === "Himalayan") {
          productCode = "HIM-PACK-BTL";
        } else if (brandName === "Kinley") {
          productCode = "KIN-PACK-BTL";
        } else if (brandName === "Rail Neer") {
          productCode = "RN-PACK-BTL";
        }
        else if (brandName === "Aceno") {
          productCode = "ACENO-PACK-BTL";
        }
        else if (brandName === "Aqua Diamond") {
          productCode = "AD-PACK-BTL";
        }
        else if (brandName === "Bizaree") {
          productCode = "BIZ-PACK-BTL";
        }
        else if (brandName === "Kc Das") {
          productCode = "KC-PACK-BTL";
        }
        else if (brandName === "Mother Dairy") {
          productCode = "MD-PACK-BTL";
        }
         else {
          productCode = "CUSTOM-PACK-BTL";
        }
      } else {
        qtyInLiters = qtyInLiters.toString().toUpperCase();
        if (isWaterChilled) {
          if (brandName === "AquaFina") {
            productCode = "AQUA-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Bailley") {
            productCode = "BAIL-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Bisleri") {
            productCode = "BIS-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Bonaqua") {
            productCode = "BON-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Himalayan") {
            productCode = "HIM-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Kinley") {
            productCode = "KIN-" + qtyInLiters + "-BTL-CLD";
          } else if (brandName === "Rail Neer") {
            productCode = "RN-" + qtyInLiters + "-BTL-CLD";
          }else if (brandName === "Aceno") {
            productCode = "ACENO-" + qtyInLiters + "-BTL-CLD"
          }
          else if (brandName === "Aqua Diamond") {
            productCode = "AD-" + qtyInLiters + "-BTL-CLD"
          }
          else if (brandName === "Bizaree") {
            productCode = "BIZ-" + qtyInLiters + "-BTL-CLD"
          }
          else if (brandName === "Kc Das") {
            productCode = "KC-" + qtyInLiters + "-BTL-CLD"
          }
          else if (brandName === "Mother Dairy") {
            productCode = "MD-" + qtyInLiters + "-BTL-CLD"
          } else {
            productCode = "CUSTOM-" + qtyInLiters + "-BTL-CLD";
          }
        } else {
          if (brandName === "AquaFina") {
            productCode = "AQUA-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Bailley") {
            productCode = "BAIL-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Bisleri") {
            productCode = "BIS-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Bonaqua") {
            productCode = "BON-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Himalayan") {
            productCode = "HIM-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Kinley") {
            productCode = "KIN-" + qtyInLiters + "-BTL-STD";
          } else if (brandName === "Rail Neer") {
            productCode = "RN-" + qtyInLiters + "-BTL-STD";
          }else if (brandName === "Aceno") {
            productCode = "ACENO-" + qtyInLiters + "-BTL-STD";
          }
          else if (brandName === "Aqua Diamond") {
            productCode = "AD-" + qtyInLiters + "-BTL-STD";
          }
          else if (brandName === "Bizaree") {
            productCode = "BIZ-" + qtyInLiters + "-BTL-STD";
          }
          else if (brandName === "Kc Das") {
            productCode = "KC-" + qtyInLiters + "-BTL-STD";
          }
          else if (brandName === "Mother Dairy") {
            productCode = "MD-" + qtyInLiters + "-BTL-STD";
          } else {
            productCode = "CUSTOM-" + qtyInLiters + "-BTL-STD";
          }
        }
      }
    }
    if(type == "Thermal Can"){
      productCode = "TH-CAN"
    }
    if (productCode === "") {
      productCode = "NO-MATCH";
    }

    return productCode;
  } catch (error) {
    console.log(
      "Server Error at getProductCode in image/image => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to getProductCode!",
      data: error,
    });
  }
};

module.exports.getImageLink = async (productCode, response) => {
  try {
    const imageFound = await ImageModel.findOne({
      productCode,
    });

    // if no image is found the sending the general link of image
    if (!imageFound) {
      return "https://waterdrop123.s3.ap-south-1.amazonaws.com/General+Image/General+Items.png";
    }

    // when found successfully!
    return imageFound.imageLink;
  } catch (error) {
    console.log(
      "Server Error at getImageLink in image/image => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to getImageLink!",
      data: error,
    });
  }
};
