const { connectDB, mongoose } = require('../db');

module.exports = async (req, res) => {
  let database = 'disconnected';
  try {
    await connectDB();
    database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  } catch (err) {
    database = 'unavailable';
  }
  res.status(200).json({ ok: true, service: 'ecommers-api', database });
};
