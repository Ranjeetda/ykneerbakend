const Location = require("../../models/location");

/**
 * Middleware to validate sessionVersion.
 * Assumes the user's `locationId` and `sessionVersion` are sent in the request headers.
 */
const validateSession = async (req, res, next) => {
    try {
        const locationId = req.headers["location-id"];
        const clientSessionVersion = parseInt(req.headers["session-version"], 10);

        if (!locationId || isNaN(clientSessionVersion)) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: Missing or invalid session data",
            });
        }

        // Fetch the current sessionVersion from the database
        const location = await Location.findById(locationId).select("sessionVersion");
        if (!location) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User not found",
            });
        }

        if (clientSessionVersion !== location.sessionVersion) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: Session is no longer valid",
            });
        }

        // Session is valid, proceed
        next();
    } catch (error) {
        console.error("Error in session validation middleware:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};

module.exports = { validateSession };
