const express = require('express');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');

const router = express.Router();

// Configure Google OAuth Strategy (prototype: expects env vars)
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: '/auth/google/callback'
      },
      (accessToken, refreshToken, profile, done) => {
        const db = router.req.app.locals.db;
        let user = db.users.find((u) => u.googleId === profile.id);

        if (!user) {
          user = {
            id: `user_${Date.now()}`,
            googleId: profile.id,
            email: profile.emails && profile.emails[0] && profile.emails[0].value,
            name: profile.displayName,
            kycStatus: 'not_submitted'
          };
          db.users.push(user);
        }

        return done(null, user);
      }
    )
  );
}

// Helper to get db safely
function getDb(req) {
  return req.app.locals.db;
}

function ensureGuest(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return res.redirect('/exchange/dashboard');
  }
  next();
}

function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  res.redirect('/login');
}

// Registration
router.get('/register', ensureGuest, (req, res) => {
  res.render('register', { errors: [], values: {} });
});

router.post('/register', ensureGuest, (req, res) => {
  const db = getDb(req);
  const { email, password, fullName } = req.body;
  const errors = [];

  if (!email) errors.push('Email is required.');
  if (!password) errors.push('Password is required.');
  if (!fullName) errors.push('Full name is required.');

  if (db.users.find((u) => u.email === email)) {
    errors.push('An account with this email already exists.');
  }

  if (errors.length) {
    return res.status(400).render('register', { errors, values: { email, fullName } });
  }

  const user = {
    id: `user_${Date.now()}`,
    email,
    password, // NOTE: plain text for prototype – NEVER do this in production
    name: fullName,
    kycStatus: 'not_submitted'
  };
  db.users.push(user);

  req.login(user, (err) => {
    if (err) {
      return res.status(500).send('Login after registration failed.');
    }
    res.redirect('/kyc/form');
  });
});

// Login
router.get('/login', ensureGuest, (req, res) => {
  res.render('login', { errors: [] });
});

router.post('/login', ensureGuest, (req, res) => {
  const db = getDb(req);
  const { email, password } = req.body;
  const errors = [];

  const user = db.users.find((u) => u.email === email && u.password === password);

  if (!user) {
    errors.push('Invalid email or password.');
    return res.status(400).render('login', { errors });
  }

  req.login(user, (err) => {
    if (err) {
      return res.status(500).send('Login failed.');
    }
    res.redirect('/exchange/dashboard');
  });
});

// Logout
router.post('/logout', ensureAuth, (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/login');
  });
});

// Google OAuth routes (only active if credentials set)
if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  router.get(
    '/auth/google',
    passport.authenticate('google', {
      scope: ['profile', 'email']
    })
  );

  router.get(
    '/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
      res.redirect('/exchange/dashboard');
    }
  );
} else {
  // Fallback for when Google OAuth is not configured
  router.get('/auth/google', (req, res) => {
    res
      .status(501)
      .send(
        'Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env file.'
      );
  });
}

module.exports = router;

