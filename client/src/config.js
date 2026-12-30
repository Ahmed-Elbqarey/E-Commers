// Where the store API lives.
// In production the API runs on the same domain as the site (Vercel serverless
// functions under /api), so the base is empty and requests stay relative.
// In development, CRA's proxy (client/package.json) forwards /api to localhost:5000.
export const API_BASE = process.env.REACT_APP_API_URL || '';
