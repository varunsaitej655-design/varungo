const router = require("express").Router();
const User = require("../models/user");
const bcrypt = require("bcryptjs");

router.post("/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation - email and password are required, username is optional
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        // Validate username if provided
        if (username) {
            if (username.length < 3 || username.length > 20) {
                return res.status(400).json({ message: "Username must be between 3 and 20 characters" });
            }

            if (!/^[a-z0-9_]+$/.test(username.toLowerCase())) {
                return res.status(400).json({ message: "Username can only contain lowercase letters, numbers, and underscores" });
            }

            // Check if username already exists
            const existingUsername = await User.findOne({ username: username.toLowerCase() });
            if (existingUsername) {
                return res.status(400).json({ message: "Username already taken" });
            }
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        // Check if email already exists
        const existingEmail = await User.findOne({ email: email.toLowerCase() });
        if (existingEmail) {
            return res.status(400).json({ message: "Email already registered" });
        }

        // Hash password
        const hashed = await bcrypt.hash(password, 10);

        // Create and save user
        const user = new User({
            username: username ? username.toLowerCase() : null,
            email: email.toLowerCase(),
            password: hashed
        });

        await user.save();

        console.log("USER SAVED:", user.username || "no username", user.email);
        res.status(201).json({ message: "User registered successfully", userId: user._id, username: user.username });

    } catch (err) {
        console.error("REGISTER ERROR:", err.message);
        console.error("REGISTER ERROR DETAILS:", err);
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern)[0];
            res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already registered` });
        } else if (err.errors) {
            const messages = Object.values(err.errors).map(e => e.message);
            res.status(400).json({ message: messages.join(", ") });
        } else {
            res.status(500).json({ message: "Error registering user: " + err.message });
        }
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: email.toLowerCase() });

        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        console.log("LOGIN SUCCESS:", user.email);
        res.json({ message: "Login successful", userId: user._id, email: user.email, username: user.username });

    } catch (err) {
        console.error("LOGIN ERROR:", err.message);
        console.error("LOGIN ERROR STACK:", err);
        res.status(500).json({ message: "Error logging in: " + err.message });
    }
});

module.exports = router;