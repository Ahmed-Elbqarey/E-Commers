// End-to-end check of the store API against a throwaway in-memory MongoDB.
process.env.JWT_SECRET = 'test-secret';
process.env.DEMO_AUTO_APPROVE = 'true';

const { MongoMemoryServer } = require('mongodb-memory-server');
const { execFileSync } = require('child_process');

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + JSON.stringify(extra) : ''}`);
}

(async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('ecommerce-app');
  process.env.MONGO_URI = uri;

  // seed catalogue + admin
  execFileSync(process.execPath, ['scripts/seed.js'], {
    env: { ...process.env, MONGO_URI: uri, ADMIN_PHONE: '01000000000', ADMIN_PASSWORD: 'AdminDemo123' },
    stdio: 'inherit'
  });

  const { connectDB } = require('../db');
  await connectDB();
  const app = require('../app');
  const server = app.listen(5099);
  const base = 'http://127.0.0.1:5099';
  const api = async (path, opts = {}) => {
    const res = await fetch(base + path, {
      method: opts.method || 'GET',
      headers: { 'content-type': 'application/json', ...(opts.token ? { 'x-auth-token': opts.token } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    return { status: res.status, data };
  };

  const health = await api('/api/health');
  check('health reports connected db', health.status === 200 && health.data.database === 'connected', health.data);

  const products = await api('/api/products');
  check('products seeded', products.status === 200 && products.data.length === 8, { count: products.data.length });
  const product = products.data[0];

  const phone = '01012345678';
  const reg = await api('/api/auth/register', { method: 'POST', body: { name: 'Test Shopper', phone, password: 'Shopper123' } });
  check('register accepted', reg.status === 201, reg.data);

  const login = await api('/api/auth/login', { method: 'POST', body: { phone, password: 'Shopper123' } });
  check('login returns token', login.status === 200 && !!login.data.token, { status: login.status });
  const token = login.data.token;

  const me = await api('/api/auth/me', { token });
  check('me returns profile', me.status === 200 && me.data.phone === phone && !me.data.password, { name: me.data && me.data.name });

  const order = await api('/api/orders', {
    method: 'POST', token,
    body: {
      items: [{ product: product._id, name: product.name, price: product.price, quantity: 2, image: product.image }],
      shippingAddress: { address: '12 Nile St', city: 'Cairo', country: 'Egypt' },
      phone,
      paymentMethod: 'cash',
      itemsPrice: product.price * 2,
      taxPrice: 0,
      shippingPrice: 0,
      totalPrice: product.price * 2
    }
  });
  check('order created', order.status === 201 && !!order.data._id, { total: order.data && order.data.totalPrice });

  const afterOrder = await api('/api/products/' + product._id);
  check('stock reduced by 2', afterOrder.data.stock === product.stock - 2, { before: product.stock, after: afterOrder.data.stock });

  const mine = await api('/api/orders/myorders', { token });
  check('my orders lists the order', mine.status === 200 && mine.data.length === 1, { count: mine.data.length });

  const adminLogin = await api('/api/auth/login', { method: 'POST', body: { phone: '01000000000', password: 'AdminDemo123' } });
  check('admin login', adminLogin.status === 200 && !!adminLogin.data.token, { status: adminLogin.status });
  const adminToken = adminLogin.data.token;

  const users = await api('/api/admin/users', { token: adminToken });
  check('admin sees users', users.status === 200 && users.data.length >= 2, { count: users.data.length });

  const allOrders = await api('/api/orders', { token: adminToken });
  check('admin sees orders', allOrders.status === 200 && allOrders.data.length === 1, { count: allOrders.data.length });

  const cancel = await api(`/api/orders/${order.data._id}/cancel`, { method: 'PUT', token });
  check('order cancelled', cancel.status === 200 && cancel.data.status === 'cancelled', { status: cancel.data && cancel.data.status });

  const afterCancel = await api('/api/products/' + product._id);
  check('stock restored on cancel', afterCancel.data.stock === product.stock, { stock: afterCancel.data.stock });

  const badLogin = await api('/api/auth/login', { method: 'POST', body: { phone, password: 'wrongpass' } });
  check('wrong password rejected', badLogin.status === 400);

  const noAuth = await api('/api/orders/myorders');
  check('orders require auth', noAuth.status === 401);

  server.close();
  await mongod.stop();

  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(err => { console.error('TEST ERROR', err); process.exit(2); });
