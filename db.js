const mongoose = require('mongoose');

// One cached connection per serverless instance: Vercel reuses the module scope
// between invocations, so the connection is opened once and then reused.
let connectionPromise = null;

function connectDB() {
  if (connectionPromise) return connectionPromise;

  const uri = process.env.MONGO_URI;
  if (!uri) return Promise.reject(new Error('MONGO_URI is not configured'));

  mongoose.set('strictQuery', true);
  connectionPromise = mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
    maxPoolSize: 5
  }).then(() => {
    console.log('MongoDB connected');
    return mongoose.connection;
  }).catch((err) => {
    connectionPromise = null;
    throw err;
  });

  return connectionPromise;
}

module.exports = { connectDB, mongoose };
