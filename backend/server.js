require('dotenv').config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const OpenAI = require("openai");
 
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));
 
// 🔑 MySQL connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD,
  database: "travel_ai",
  port: 3306
});
 
// 🔌 Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error("❌ MySQL error:", err.message);
    return;
  }
  console.log("✅ MySQL Connected");
});
 
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
 
// ================================================
// 👤 AUTH ROUTES
// ================================================
 
// 📝 Register
app.post("/register", (req, res) => {
  const { name, email, password } = req.body;
 
  if (!name || !email || !password) {
    return res.send("All fields required");
  }
 
  const sql = "INSERT INTO users (Name, Email, Password) VALUES (?, ?, ?)";
 
  db.query(sql, [name, email, password], (err) => {
    if (err) {
      console.error(err);
      return res.send("Registration failed");
    }
    res.send("User registered successfully");
  });
});
 
// 🔐 Login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
 
  if (!email || !password) {
    return res.send("All fields are required");
  }
 
  const sql = "SELECT * FROM users WHERE Email = ? AND Password = ?";
 
  db.query(sql, [email, password], (err, results) => {
    if (err) {
      console.log(err);
      return res.send("Login failed");
    }
    if (results.length > 0) {
      res.json({ success: true, user: { id: results[0].UserID, name: results[0].Name, email: results[0].Email } });
    } else {
      res.send("Invalid email or password");
    }
  });
});
 
// ================================================
// 🤖 AI CHAT ROUTE
// ================================================
 
app.post("/ai-chat", (req, res) => {
  const { message, location, budget, days, mood } = req.body;
 
  if (!message) {
    return res.send("Please ask a travel-related question.");
  }
 
  let response = `✈️ Travel AI Recommendation\n\n`;
  response += `📍 Location: ${location}\n`;
  response += `💰 Budget: ₹${budget}\n`;
  response += `🗓 Days: ${days}\n`;
  response += `😊 Mood: ${mood}\n\n`;
  response += `🗺 Suggested Plan:\n`;
 
  if (mood === "Family") {
    response += `Day 1: Beach visit + local sightseeing\nDay 2: Forts, temples & family-friendly attractions\nDay 3: Shopping + relaxation\n`;
  } else if (mood === "Couple") {
    response += `Day 1: Romantic beach sunset\nDay 2: Candlelight dinner + cruise\nDay 3: Spa & leisure\n`;
  } else if (mood === "Friends") {
    response += `Day 1: City exploration + street food\nDay 2: Adventure activities\nDay 3: Nightlife + local experiences\n`;
  } else {
    response += `Day 1: Explore city\nDay 2: Adventure activities\nDay 3: Free exploration\n`;
  }
 
  response += `\n🧠 Your Question:\n"${message}"\n\n`;
  response += `🤖 AI Tip: Travel during off-season to save money.`;
 
  res.send(response);
});
 
// ================================================
// 🌍 DESTINATIONS ROUTES
// ================================================
 
// GET all destinations
app.get("/destinations", (req, res) => {
  const sql = "SELECT * FROM destination";
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch destinations" });
    }
    res.json(results);
  });
});
 
// GET single destination by ID
app.get("/destinations/:id", (req, res) => {
  const sql = "SELECT * FROM destination WHERE DestID = ?";
  db.query(sql, [req.params.id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch destination" });
    }
    res.json(results[0]);
  });
});
 
// ================================================
// 🏨 HOTELS ROUTES
// ================================================
 
// GET all hotels
app.get("/hotels", (req, res) => {
  const sql = "SELECT * FROM hotel";
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch hotels" });
    }
    res.json(results);
  });
});
 
// GET hotels by location
app.get("/hotels/destination/:name", (req, res) => {
  const sql = "SELECT * FROM hotel WHERE Location = ?";
  db.query(sql, [req.params.name], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch hotels" });
    }
    res.json(results);
  });
});
 
// ================================================
// 🚆 TRANSPORT ROUTES
// ================================================
 
// GET all transport
app.get("/transport", (req, res) => {
  const sql = "SELECT * FROM transport";
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch transport" });
    }
    res.json(results);
  });
});
 
// ================================================
// 📋 BOOKINGS ROUTES
// ================================================
 
// GET all bookings with JOIN
app.get("/bookings", (req, res) => {
  const sql = `
    SELECT 
      booking.BookingID,
      users.Name AS UserName,
      destination.DestName AS Destination,
      hotel.HotelName AS Hotel,
      hotel.PricePerNight AS HotelCost,
      transport.Type AS Transport,
      transport.Cost AS TransportCost
    FROM booking
    JOIN users ON booking.UserID = users.UserID
    JOIN destination ON booking.DestID = destination.DestID
    JOIN hotel ON booking.HotelID = hotel.HotelID
    JOIN transport ON booking.TransportID = transport.TransportID
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch bookings" });
    }
    res.json(results);
  });
});
 
// GET bookings for a specific user
app.get("/bookings/user/:userId", (req, res) => {
  const sql = `
    SELECT 
      booking.BookingID,
      users.Name AS UserName,
      destination.DestName AS Destination,
      hotel.HotelName AS Hotel,
      hotel.PricePerNight AS HotelCost,
      transport.Type AS Transport,
      transport.Cost AS TransportCost
    FROM booking
    JOIN users ON booking.UserID = users.UserID
    JOIN destination ON booking.DestID = destination.DestID
    JOIN hotel ON booking.HotelID = hotel.HotelID
    JOIN transport ON booking.TransportID = transport.TransportID
    WHERE booking.UserID = ?
  `;
  db.query(sql, [req.params.userId], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch bookings" });
    }
    res.json(results);
  });
});
 
// POST create a new booking
app.post("/bookings", (req, res) => {
  const { userId, destId, hotelId, transportId } = req.body;
 
  if (!userId || !destId || !hotelId || !transportId) {
    return res.status(400).json({ error: "All fields required" });
  }
 
  const sql = "INSERT INTO booking (UserID, DestID, HotelID, TransportID) VALUES (?, ?, ?, ?)";
  db.query(sql, [userId, destId, hotelId, transportId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Booking failed" });
    }
    res.json({ success: true, bookingId: result.insertId });
  });
});
 
// DELETE a booking
app.delete("/bookings/:id", (req, res) => {
  const sql = "DELETE FROM booking WHERE BookingID = ?";
  db.query(sql, [req.params.id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to delete booking" });
    }
    res.json({ success: true });
  });
});
 
// ================================================
// 🚀 Start server
// ================================================
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});

app.get("/users", (req, res) => {
  db.query("SELECT UserID, Name FROM users", (err, results) => {
    if (err) return res.status(500).json({ error: "Failed" });
    res.json(results);
  });
});