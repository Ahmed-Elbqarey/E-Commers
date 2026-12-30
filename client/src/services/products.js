import axios from 'axios';
import demoProducts from '../data/demoProducts';
import { API_BASE } from '../config';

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
    const status = err.response && err.response.status;
    // 503 means the API is deployed but its database is not reachable yet.
    if (status === 503) {
      demoMode = true;
      return demoProducts;
    }
    // Any other error response means the API is there and answered.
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
