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

router.get('/form', ensureAuth, (req, res) => {
  const db = getDb(req);
  const existing = db.kycs.find((k) => k.userId === req.user.id);

  res.render('kyc-form', {
    values: existing || {},
    status: req.user.kycStatus || 'not_submitted'
  });
});

router.post('/form', ensureAuth, (req, res) => {
  const db = getDb(req);
  const { fullName, dateOfBirth, address, idNumber } = req.body;
  const errors = [];

  if (!fullName) errors.push('Full name is required.');
  if (!dateOfBirth) errors.push('Date of birth is required.');
  if (!address) errors.push('Address is required.');
  if (!idNumber) errors.push('Government ID number is required.');

  if (errors.length) {
    return res.status(400).render('kyc-form', {
      errors,
      values: { fullName, dateOfBirth, address, idNumber },
      status: req.user.kycStatus || 'not_submitted'
    });
  }

  let record = db.kycs.find((k) => k.userId === req.user.id);
  if (!record) {
    record = { userId: req.user.id };
    db.kycs.push(record);
  }

  record.fullName = fullName;
  record.dateOfBirth = dateOfBirth;
  record.address = address;
  record.idNumber = idNumber;
  record.status = 'pending_review';

  // Update user KYC status (simulated auto-approval for prototype)
  const user = db.users.find((u) => u.id === req.user.id);
  if (user) {
    user.kycStatus = 'approved';
  }

  res.render('kyc-success', {
    status: user ? user.kycStatus : 'approved'
  });
});

module.exports = router;

