const app = require('../app');
const { connectDB } = require('../db');

// Every /api/* request lands here; the Express app does the routing.
module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database unavailable:', err.message);
    res.status(503).json({
      error: 'database_unavailable',
      message: 'The store database is not reachable right now.'
    });
    return;
  }
  return app(req, res);
};
