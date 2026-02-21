import { ContactUs } from "../models/contactUs.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";

const contactUs = async (req, res) => {
    const { name, email, message } = req.body;
    const { shop } = req.query;

    // Validate required fields
    if (
        [name, email, message, shop].some(
            (item) => item?.trim() === "" || item === undefined || item === null
        )
    ) {
        return handleErrorResponse(res, "All fields are required", 400);
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return handleErrorResponse(res, "Invalid email format.", 400);
    }

    try {
        const isUserExist = await credential(shop);
        if (!isUserExist) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        await ContactUs.create({
            name,
            email,
            message,
            shopName: shop
        });

        return res.status(201).json({ message: "Your query has been submitted successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Unable to retrieve the query. Please try again", 500);
    }
};

export { contactUs };
