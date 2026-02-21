import CryptoJS from "crypto-js";
import { handleErrorResponse } from "../utils/ApiError.js";

export const verifyWebhook = (req, res, next) => {
    try {
        const hmacHeader = req.headers["x-shopify-hmac-sha256"]?.trim();
        const body = req.rawBody;

        // Generate HMAC using crypto-js
        const generatedHmac = CryptoJS.HmacSHA256(body, process.env.SHOPIFY_API_SECRET)
            .toString(CryptoJS.enc.Base64)
            .trim();

        if (generatedHmac !== hmacHeader) {
            console.log("HMAC mismatch: Unauthorized webhook");
            return handleErrorResponse(res, "Unauthorized webhook", 401);
        }
        next();
    } catch (error) {
        return handleErrorResponse(res, "Internal Server Error", 500);
    }
};

export const rawBodyHandler = (req, res, buf, encoding) => {
    if (buf && buf.length) {
        req.rawBody = buf.toString(encoding || "utf8");
    }
};
