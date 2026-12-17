const { default: axios } = require("axios");
const UserModel = require("../../models/user");

exports.otplessUserData = async (req, res, next) => {
  try {
    const token = req.query.token;

    if (!token || typeof token !== "string" || token.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing token parameter",
      });
    }

    const payload = { token };

    const config = {
      headers: {
        clientId: process.env.OTPLESS_CLIENT_ID,
        clientSecret: process.env.OTPLESS_CLIENT_SECRET,
        "Content-Type": "application/json",
      },
    };

    console.log(
      "Request URL:",
      "https://user-auth.otpless.app/auth/v1/validate/token"
    );
    console.log("Headers:", config.headers);
    console.log("Token:", token);

    const response = await axios.post(
      "https://user-auth.otpless.app/auth/v1/validate/token",
      payload,
      config
    );

    console.log("OTPless API Response:", response.data);

    if (response.status !== 200 || response.data.status !== "SUCCESS") {
      throw new Error(response.data.message || "OTPless verification failed");
    }

    const userIdentity = response.data.identities.find(
      (identity) => identity.identityType === "MOBILE"
    );

    if (!userIdentity) {
      throw new Error("No mobile identity found in the response");
    }

    // Extract the last 10 digits of the phone number
    const phoneNumber1 = userIdentity.identityValue.slice(-10);
    const phoneNumber = userIdentity.identityValue;
    const waName = userIdentity.name;

    const userExists = await UserModel.findOne({
      phone: phoneNumber1,
      isDeleted: false,
    });

    res.status(200).json({
      success: true,
      message: "User data fetched successfully",
      data: {
        waNumber: phoneNumber,
        waName: waName,
        isUserPresent: !!userExists,
      },
    });
  } catch (error) {
    console.error("OTPless Error:", error.message);
    console.error("Error Details:", error.response?.data || error.stack);

    res.status(500).json({
      success: false,
      message: error.response?.data?.message || "Authentication failed",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
