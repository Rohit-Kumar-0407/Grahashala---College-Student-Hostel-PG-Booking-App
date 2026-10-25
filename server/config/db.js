const mongoose = require('mongoose');

// Disable Mongoose command buffering so queries don't hang if disconnected
mongoose.set('bufferCommands', false);

let isConnecting = false;
let isConnected = false;
let useMemoryStore = true; // Default to memory until MongoDB handshake completes

const connectDB = async () => {
  if (isConnected || isConnecting) return;
  isConnecting = true;

  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/probuy';

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 1500,
    });
    isConnected = true;
    useMemoryStore = false;
    isConnecting = false;
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    useMemoryStore = true;
    isConnected = false;
    isConnecting = false;
    console.warn(`⚠️ Local MongoDB not reachable (${err.message}).`);
    console.log(`🚀 Activating Probuy In-Memory Database Engine for zero-friction local development.`);
  }
};

const getDBMode = () => {
  if (mongoose.connection && mongoose.connection.readyState === 1 && !useMemoryStore) {
    return 'mongodb';
  }
  return 'memory';
};

module.exports = { connectDB, getDBMode };
