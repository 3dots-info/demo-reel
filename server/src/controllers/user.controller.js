import { User } from "../models/userInfo.model.js";
import { handleErrorResponse, mongodbIdVerify } from "../utils/ApiError.js";
import validator from "validator";

// create user information
const createUser = async (req, res) => {
    const { firstName, lastName, email, storeUrl, phoneNumber, designation } = req.body;

    const locale = "any"; // Validates phone numbers from all countries

    // Validate string fields
    if (
        [firstName, lastName, email, storeUrl, designation, phoneNumber].some(
            (item) =>
                typeof item !== "string" ||
                item.trim() === "" ||
                item === undefined ||
                item === null
        )
    ) {
        return handleErrorResponse(res, "All fields are required!", 400);
    }

    const phoneNumberString = phoneNumber.toString(); // Ensure phone number is treated as a string

    if (!validator.isEmail(email)) {
        return handleErrorResponse(res, "Invalid email format", 400);
    }

    // Validate phone number format
    if (!validator.isMobilePhone(phoneNumberString, locale)) {
        return handleErrorResponse(res, "Invalid phone number", 400);
    }

    try {
        // Retrieve users with matching email or phoneNumber
        const existingUser = await User.findOne({
            $or: [{ email: email }, { phoneNumber: phoneNumber }]
        });

        if (existingUser) {
            if (existingUser.email === email) {
                return handleErrorResponse(
                    res,
                    "Email already exists. Please use a different email.",
                    400
                );
            }

            if (existingUser.phoneNumber === phoneNumber) {
                return handleErrorResponse(
                    res,
                    "Phone number already exists. Please use a different phone number.",
                    400
                );
            }
        }

        // Create a new user information
        await User.create({
            firstName,
            lastName,
            email,
            storeUrl,
            phoneNumber,
            designation
        });

        return res.status(201).json({ message: "User has been successfully registered" });
    } catch (error) {
        return handleErrorResponse(res, "Internal Server Error: Unable to create user.", 500);
    }
};

const getUser = async (req, res) => {
    const { id } = req.params;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // find user
        const user = await User.findById({ _id: id });

        if (!user) {
            return handleErrorResponse(res, "User not found", 404);
        }

        return res.status(200).json({
            message: "User retrieved successfully",
            Data: user
        });
    } catch (error) {
        return handleErrorResponse(res, "Internal Server Error: Unable to retrieve user.", 500);
    }
};

export { createUser, getUser };
