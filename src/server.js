require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const passport = require('passport');

// Initialize app
const app = express();
const PORT = process.env.PORT || 3000;

// In-memory stores for prototype (NOT for production)
const db = {
  users: [],
  kycs: [],
  orders: [],
  markets: [
    { symbol: 'BTC-USD', base: 'BTC', quote: 'USD', price: 45000 },
    { symbol: 'ETH-USD', base: 'ETH', quote: 'USD', price: 3200 },
    { symbol: 'SOL-USD', base: 'SOL', quote: 'USD', price: 110 }
  ]
};

// Make db available to routes via app locals
app.locals.db = db;

// View engine setup
app.set('views', path.join(__dirname, '..', 'views'));
app.set('view engine', 'ejs');

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(express.static(path.join(__dirname, '..', 'public')));

// Passport serialization (very simplified for prototype)
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  const user = db.users.find((u) => u.id === id);
  done(null, user || null);
});

// Routes
const authRoutes = require('./routes/auth');
const kycRoutes = require('./routes/kyc');
const exchangeRoutes = require('./routes/exchange');

app.use((req, res, next) => {
  res.locals.currentUser = req.user || null;
  next();
});

app.use('/', authRoutes);
app.use('/kyc', kycRoutes);
app.use('/exchange', exchangeRoutes);

app.get('/', (req, res) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  res.redirect('/exchange/dashboard');
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Crypto exchange prototype listening on http://localhost:${PORT}`);
});

