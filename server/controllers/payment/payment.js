const axios = require("axios");
const { signatureCreation } = require("../../utils/signatureCreation");
const {
  CASHFREE_APP_ID,
  CASHFREE_SECRET_ID,
  CASHFREE_X_API_VERSION,
  CASHFREE_URL,
  CASHFREE_DEVELOPER,
} = require("../../configs/config");
const { validateInput } = require("./validateInput");

/**
 * This controller helps in generating token for online payment
 * @access private
 * @url = POST  /api/v1/payment/initiatePayment
 */
module.exports.initiatePayment = async (request, response, next) => {
  const {
    orderId,
    orderAmount,
    orderCurrency,
    customerId,
    customerName,
    customerPhone,
  } = request.body;
  const { isValid, message } = validateInput(orderAmount, orderCurrency, customerId, customerPhone);
  if (isValid === false) {
    return response.status(404).json({
      success: false,
      message: message,
    });
  }
  const postData = {
    order_id: orderId,
    order_amount: orderAmount,
    order_currency: orderCurrency,
    customer_details: {
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customerPhone,
    },
  };
  var post_data = JSON.stringify(postData);
  let axiosConfig = {
    headers: {
      "Content-Type": "application/json",
      "x-api-version": CASHFREE_X_API_VERSION,
      "x-client-id": CASHFREE_APP_ID,
      "x-client-secret": CASHFREE_SECRET_ID,
      "x-request-id": CASHFREE_DEVELOPER,
    },
  };

  try {
    const result = await axios.post(
      CASHFREE_URL,
      postData,
      axiosConfig
    );

    return response.status(200).json({
      success: true,
      message: "Token Generated Successfully",
      data: result.data.payment_session_id
    });
  } catch (error) {
    console.error(`Error: ${error}`);
    if (error.response) {
      const { status, data } = error.response;
      return response.status(status).json({
        success: false,
        message: data.message || data.code || "Payment initiation failed",
      });
    }
    return response.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * This controller helps in varifying the payment
 * @access private
 * @url = POST  /api/v1/payments/verifyPayement
 */
module.exports.verifyPayment = async (request, response, next) => {
  const { orderId } = request.body;
  const postData = { orderId };
  const signature = signatureCreation(postData, CASHFREE_SECRET_ID);

  const axiosConfig = {
    headers: {
      "Content-Type": "application/json",
      "x-api-version": CASHFREE_X_API_VERSION,
      "x-client-id": CASHFREE_APP_ID,
      "x-client-secret": CASHFREE_SECRET_ID,
      // "x-Cf-Signature": signature,
      "x-request-id": CASHFREE_DEVELOPER,
    },
  };

  try {
    const result = await axios.get(`${CASHFREE_URL}/${orderId}`, axiosConfig);

    if (result.status === 200 && result.data.order_status === "PAID") {
      return response.json({
        success: true,
        message: "Payment Successful",
        data: result.data,
      });
    } else {
      return response.status(500).json({
        success: false,
        message: "Payment Unsuccessful",
        data: result.data,
      });
    }
  } catch (error) {
    console.error(`Error: ${error}`);
    if (error.response) {
      const { status, data } = error.response;
      return response.status(status).json({
        success: false,
        message: data.message || "Payment verification failed",
      });
    }
    return response.status(500).json({ success: false, message: "Server error" });
  }
};
