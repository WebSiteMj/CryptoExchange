const express = require('express');

const router = express.Router();

function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  res.redirect('/login');
}

function getDb(req) {
  return req.app.locals.db;
}

router.get('/dashboard', ensureAuth, (req, res) => {
  const db = getDb(req);
  const userOrders = db.orders.filter((o) => o.userId === req.user.id);

  res.render('dashboard', {
    markets: db.markets,
    orders: userOrders,
    kycStatus: req.user.kycStatus || 'not_submitted'
  });
});

router.post('/order', ensureAuth, (req, res) => {
  const db = getDb(req);
  const { symbol, side, quantity } = req.body;

  if (req.user.kycStatus !== 'approved') {
    return res.status(403).send('KYC must be approved before trading.');
  }

  const market = db.markets.find((m) => m.symbol === symbol);
  if (!market) {
    return res.status(400).send('Unknown market symbol.');
  }

  const qty = parseFloat(quantity);
  if (Number.isNaN(qty) || qty <= 0) {
    return res.status(400).send('Quantity must be a positive number.');
  }

  const order = {
    id: `order_${Date.now()}`,
    userId: req.user.id,
    symbol,
    side: side === 'sell' ? 'sell' : 'buy',
    quantity: qty,
    price: market.price,
    createdAt: new Date().toISOString()
  };

  db.orders.push(order);

  res.redirect('/exchange/dashboard');
});

// Simple JSON APIs for frontend or testing
router.get('/api/markets', ensureAuth, (req, res) => {
  const db = getDb(req);
  res.json(db.markets);
});

router.get('/api/orders', ensureAuth, (req, res) => {
  const db = getDb(req);
  const userOrders = db.orders.filter((o) => o.userId === req.user.id);
  res.json(userOrders);
});

module.exports = router;

