
import asyncHandler from "../utils/asycnHandler.js";
import ApiError from "../utils/apiErrorHandling.js";
import ApiResponse from "../utils/apiResponceHandling.js";
import { User } from "../models/user.model.js";

const registerUser = asyncHandler(async (req, res) => {
    // Steps for registering a new user:
    // step 1: Get user details from request body from frontend
    // step 2: Validate required fields
    // step 3: Validate password length
    // step 4: Normalize email and username
    // step 5: Check whether user already exists
    // step 6: Create new user
    // step 7: Fetch user without sensitive fields
    // step 8: Send success response

    // 1. Get user details from request body
    const { fullName, userName, email, password } = req.body;
    console.log("Full Name : ", fullName);
    console.log("User Name : ", userName);
    console.log("Email : ", email);
    console.log("Password : ", password);


    // 2. Validate required fields
    if (!fullName || !userName || !email || !password) {
        throw new ApiError(400, "All fields are required!");
    }

    // 3. Validate password length
    if (password.length < 6) {
        throw new ApiError(400, "Password must be at least 6 characters long!");
    }

    // 4. Normalize email and username
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = userName.trim().toLowerCase();

    // 5. Check whether user already exists
    const userExist = await User.findOne({
        $or: [
            { email: normalizedEmail },
            { userName: normalizedUsername }
        ]
    });

    if (!userExist) {
        throw new ApiError(409, "Email or username already exists!");
    }

    // 6. Create new user
    const user = await User.create({
        fullName,
        userName: normalizedUsername,
        email: normalizedEmail,
        password
    });

    // 7. Fetch user without sensitive fields
    const createdUser = await User.findById(user._id)
        .select("-password -refreshToken");

    if (!createdUser) {
        throw new ApiError(500, "Failed to create account!");
    }

    // 8. Send success response
    return res.status(201).json(
        new ApiResponse(
            201,
            createdUser,
            "Account created successfully!"
        )
    );
    console.log("Account Created : ", createdUser);
});

// const loginUser = asyncHandler(async (req, res) => {
//     const { email, password } = req.body;

//     if (!email) {
//         throw new ApiError(400, "Please enter the email !!");
//     }

//     if (!password) {
//         throw new ApiError(400, "Please enter the password !!");
//     }

//     if()
// })

export { registerUser };
