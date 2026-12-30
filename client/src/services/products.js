import axios from 'axios';
import demoProducts from '../data/demoProducts';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_TIMEOUT = 4000;

// True once we have learned that no API is reachable in this browser.
let demoMode = false;

export const isDemoMode = () => demoMode;

// Products from the API, or the bundled sample catalogue when the API does not answer.
export async function fetchProducts() {
  try {
    const res = await axios.get(`${API_BASE}/api/products`, { timeout: API_TIMEOUT });
    demoMode = false;
    return res.data;
  } catch (err) {
    // An error response means the API is there and answered; only an unreachable API is a demo.
    if (err.response) {
      throw err;
    }
    demoMode = true;
    return demoProducts;
  }
}

// Whether a real API is usable right now, so pages that need it can say so.
export async function isApiAvailable() {
  if (demoMode) {
    return false;
  }
  try {
    await axios.get(`${API_BASE}/api/health`, { timeout: API_TIMEOUT });
    return true;
  } catch (err) {
    if (!err.response) {
      demoMode = true;
      return false;
    }
    return true;
  }
}
