const pool = require("./db");
const bcrypt = require("bcrypt");

const seedDatabase = async () => {
  try {
    // Create demo user
    const hashedPassword = await bcrypt.hash("Demo@123", 10);

    const userResult = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name
       RETURNING id`,
      ["Demo User", "demo@sweety.com", hashedPassword]
    );

    const userId = userResult.rows[0].id;

    // Sample glucose readings
    const readings = [
      ["2026-12-28", "Morning (fasting)", 105],
      ["2026-12-28", "After breakfast", 135],
      ["2026-12-28", "After lunch", 125],
      ["2026-12-28", "After dinner", 140],
      ["2026-12-29", "Morning (fasting)", 110],
      ["2026-12-29", "After breakfast", 145],
      ["2026-12-30", "Morning (fasting)", 100]
    ];

    for (const reading of readings) {
      await pool.query(
        `INSERT INTO readings
         (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot)
         DO NOTHING`,
        [userId, ...reading]
      );
    }

    console.log("Seed data inserted successfully!");
    console.log("Demo email: demo@sweety.com");
    console.log("Demo password: Demo@123");
  } catch (error) {
    console.error("Seed error:", error.message);
  } finally {
    await pool.end();
  }
};

seedDatabase();