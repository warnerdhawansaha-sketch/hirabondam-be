import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import path from "path";

import { connectDB } from "./lib/db.js";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { app, server } from "./lib/socket.js";

dotenv.config();

const PORT = process.env.PORT;
const __dirname = path.resolve();

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
    optionsSuccessStatus: 200
  })
);

// Test database connection endpoint
app.get("/api/test", async (req, res) => {
  try {
    const mongoose = await import('mongoose');
    
    // Test direct connection
    await mongoose.default.connect("mongodb+srv://ashishcheruku:arreentraidii@cluster0.d4x4s0c.mongodb.net/test");
    
    const connectionState = mongoose.default.connection.readyState;
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({ 
      message: "Backend is running", 
      dbState: states[connectionState],
      mongoUri: process.env.MONGODB_URI ? "Set" : "Not set",
      directConnectionTest: "SUCCESS"
    });
  } catch (error) {
    res.status(500).json({ 
      error: error.message,
      directConnectionTest: "FAILED"
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

// Static file serving disabled for separate frontend/backend deployments
// if (process.env.NODE_ENV === "production") {
//   app.use(express.static(path.join(__dirname, "../frontend/dist")));

//   app.get("*", (req, res) => {
//     res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
//   });
// }

server.listen(PORT, () => {
  console.log("server is running on PORT:" + PORT);
  connectDB();
});
