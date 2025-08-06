const express = require("express");
const fs = require("fs");
const cors = require("cors");

// Create an Express app instance
const app = express();

// Enable CORS so the API can be called from anywhere (e.g. from a TikTok effect)
app.use(cors());

// Read all promo codes from a local text file. Each line should contain a single code.
// If the file is missing or empty, the server will still start but there will be no codes to distribute.
const codes = fs.readFileSync("codes.txt", "utf-8").split("\n").filter(Boolean);

// Track codes that have been issued today. This array resets at midnight.
let usedToday = [];

/**
 * Resets the daily limit by clearing the list of issued codes.
 * This function is called automatically at midnight every day.
 */
function resetDailyLimit() {
  usedToday = [];
}

// Periodically check whether it is midnight and reset the daily limit if so.
setInterval(() => {
  const now = new Date();
  // When the time is exactly midnight (00:00), clear the usedToday array.
  if (now.getHours() === 0 && now.getMinutes() === 0) {
    resetDailyLimit();
  }
}, 60 * 1000); // Check every minute

/**
 * Main endpoint that serves promo codes. Each request returns a JSON object with either
 * a code or a message indicating that the daily limit has been reached. If all codes
 * have been exhausted, the API also returns a limit message.
 */
app.get("/get-code", (req, res) => {
  // Enforce a hard daily cap of 1000 issued codes. Users beyond the limit get a message.
  if (usedToday.length >= 1000) {
    return res.json({
      status: "limit_reached",
      message: "Промокоды на сегодня закончились. Приходите после полуночи!",
    });
  }

  // Filter out codes that have already been used today.
  const available = codes.filter((code) => !usedToday.includes(code));

  // If there are no more available codes, return a limit message.
  if (available.length === 0) {
    return res.json({ status: "limit_reached", message: "Коды закончились." });
  }

  // Randomly select a code from the available pool.
  const code = available[Math.floor(Math.random() * available.length)];
  usedToday.push(code);

  res.json({ status: "ok", code });
});

// Use the port provided by the environment (e.g. Render) or default to 3000 for local development.
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`✅ Promo code server is running on port ${port}`);
});
