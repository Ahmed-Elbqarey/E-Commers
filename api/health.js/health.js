// Health check for the store API.
module.exports = (req, res) => {
  res.status(200).json({ ok: true, service: 'ecommers-api' });
};
