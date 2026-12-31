
const bcrypt = require("bcrypt");
const pool = require("./db");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access token required"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token"
            });
        }

        req.user = user;
        next();
    });
};
// Server Port
const PORT = process.env.PORT || 5000;


// 1. Home API
app.get("/", (req, res) => {
    res.send("Welcome to Sweety API!");
});


// 2. Test Database API
app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            message: "PostgreSQL Connected Successfully!",
            time: result.rows[0].now
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});


// 3. Register API
app.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Check existing email
        const existingUser = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user into PostgreSQL
        const result = await pool.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, created_at`,
            [name, email, hashedPassword]
        );

        res.status(201).json({
            message: "Registration successful",
            user: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Registration failed"
        });
    }
});


// 4. Login API
app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user by email
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        // Compare password with hashed password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Check JWT secret
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        // Generate JWT Token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // Login successful
        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});


 // 5. Add Glucose Reading API
app.post("/readings", authenticateToken, async (req, res) => {
    try {
        const { reading_date, time_slot, glucose_value } = req.body;

        const allowedSlots = [
            "Morning (fasting)",
            "After breakfast",
            "After lunch",
            "After dinner"
        ];

        // 1. Check required fields
        if (!reading_date || !time_slot || glucose_value === undefined || glucose_value === null || glucose_value === "") {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        // 2. Validate date
        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date) ||
            !Number.isFinite(Date.parse(reading_date)) ||
            new Date(reading_date).toISOString().slice(0, 10) !== reading_date
        ) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        const today = new Date().toISOString().slice(0, 10);

        if (reading_date > today) {
            return res.status(400).json({
                message: "Date cannot be in the future."
            });
        }

        // 3. Validate time slot
        if (!allowedSlots.includes(time_slot)) {
            return res.status(400).json({
                message: "Invalid time slot."
            });
        }

        // 4. Validate glucose value
        if (
            !Number.isInteger(Number(glucose_value)) ||
            Number(glucose_value) < 40 ||
            Number(glucose_value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        // 5. Check maximum 4 readings per day
        const countResult = await pool.query(
            `SELECT COUNT(*) 
             FROM readings
             WHERE user_id = $1 AND reading_date = $2`,
            [req.user.id, reading_date]
        );

        if (Number(countResult.rows[0].count) >= 4) {
            return res.status(400).json({
                message: "You can add only 4 readings per day."
            });
        }

        // 6. Insert reading into PostgreSQL
        const result = await pool.query(
            `INSERT INTO readings
             (user_id, reading_date, time_slot, glucose_value)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                req.user.id,
                reading_date,
                time_slot,
                Number(glucose_value)
            ]
        );

        res.status(201).json({
            message: "Glucose reading added successfully!",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "You already have a reading for this time slot and date."
            });
        }

        res.status(500).json({
            message: "Failed to add glucose reading."
        });
    }
});

// 5. Start Server
app.listen(PORT, () => {
    console.log(`Sweety server running on port ${PORT}`);
});

// 6. Get Glucose Readings API
app.get("/readings", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, reading_date, time_slot, glucose_value,
                    created_at, updated_at
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, time_slot ASC`,
            [req.user.id]
        );

        res.status(200).json({
            message: "Glucose readings fetched successfully!",
            readings: result.rows
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch glucose readings."
        });
    }
});
// 7. Update Glucose Reading API
app.put("/readings/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { reading_date, time_slot, glucose_value } = req.body;

        const allowedSlots = [
            "Morning (fasting)",
            "After breakfast",
            "After lunch",
            "After dinner"
        ];

        // Validate required fields
        if (!reading_date || !time_slot || glucose_value === undefined) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        // Validate reading ID
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: "Invalid reading ID."
            });
        }

        // Validate date
        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date) ||
            !Number.isFinite(Date.parse(reading_date)) ||
            new Date(reading_date).toISOString().slice(0, 10) !== reading_date
        ) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        const today = new Date().toISOString().slice(0, 10);

        if (reading_date > today) {
            return res.status(400).json({
                message: "Date cannot be in the future."
            });
        }

        // Validate time slot
        if (!allowedSlots.includes(time_slot)) {
            return res.status(400).json({
                message: "Invalid time slot."
            });
        }

        // Validate glucose value
        if (
            !Number.isInteger(Number(glucose_value)) ||
            Number(glucose_value) < 40 ||
            Number(glucose_value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        // Update only the logged-in user's reading
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 glucose_value = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [
                reading_date,
                time_slot,
                Number(glucose_value),
                id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        res.status(200).json({
            message: "Glucose reading updated successfully!",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "A reading already exists for this date and time slot."
            });
        }

        res.status(500).json({
            message: "Failed to update glucose reading."
        });
    }
});

// 8. Delete Glucose Reading API
app.delete("/readings/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Validate reading ID
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: "Invalid reading ID."
            });
        }

        // Delete only the logged-in user's reading
        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        res.status(200).json({
            message: "Glucose reading deleted successfully!",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to delete glucose reading."
        });
    }
});

// 9. Daily Glucose Report API
app.get("/reports/daily", authenticateToken, async (req, res) => {
    try {
        const { date } = req.query;

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                message: "Please provide a valid date (YYYY-MM-DD)."
            });
        }

        const result = await pool.query(
            `SELECT
                COUNT(*) AS total_readings,
                MAX(glucose_value) AS maximum,
                MIN(glucose_value) AS minimum,
                ROUND(AVG(glucose_value), 1) AS average
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2`,
            [req.user.id, date]
        );

        const readings = await pool.query(
            `SELECT id, reading_date, time_slot, glucose_value
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             ORDER BY time_slot ASC`,
            [req.user.id, date]
        );

        res.status(200).json({
            message: "Daily report fetched successfully!",
            date: date,
            summary: result.rows[0],
            readings: readings.rows
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch daily report."
        });
    }
});

// 10. Month-to-Date Report API
app.get("/reports/month-to-date", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                COUNT(*) AS total_readings,
                MAX(glucose_value) AS maximum,
                MIN(glucose_value) AS minimum,
                ROUND(AVG(glucose_value), 1) AS average
             FROM readings
             WHERE user_id = $1
             AND reading_date >= DATE_TRUNC('month', CURRENT_DATE)::DATE
             AND reading_date <= CURRENT_DATE`,
            [req.user.id]
        );

        res.status(200).json({
            message: "Month-to-date report fetched successfully!",
            period: "Current month",
            summary: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch month-to-date report."
        });
    }
});

// 11. Previous Full-Month Report API
app.get("/reports/previous-month", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                COUNT(*) AS total_readings,
                MAX(glucose_value) AS maximum,
                MIN(glucose_value) AS minimum,
                ROUND(AVG(glucose_value), 1) AS average
             FROM readings
             WHERE user_id = $1
             AND reading_date >=
                 (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE
             AND reading_date <
                 DATE_TRUNC('month', CURRENT_DATE)::DATE`,
            [req.user.id]
        );

        res.status(200).json({
            message: "Previous month report fetched successfully!",
            period: "Previous full month",
            summary: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch previous month report."
        });
    }
});