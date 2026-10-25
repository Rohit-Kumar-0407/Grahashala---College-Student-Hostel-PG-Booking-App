const mongoose = require('mongoose');

let isConnected = false;
let useMemoryStore = false;

const connectDB = async () => {
  if (isConnected) return;

  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/probuy';

  try {
    // Attempt real MongoDB connection with short serverSelectionTimeoutMS
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2000,
    });
    isConnected = true;
    useMemoryStore = false;
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.warn(`⚠️ Local MongoDB not reachable (${err.message}).`);
    console.log(`🚀 Activating Probuy In-Memory Database Engine for zero-friction local development.`);
    useMemoryStore = true;
    isConnected = true;
  }
};

const getDBMode = () => (useMemoryStore ? 'memory' : 'mongodb');

module.exports = { connectDB, getDBMode };
