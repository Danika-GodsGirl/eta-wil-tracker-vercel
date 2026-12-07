'use strict';

const db = require('../lib/db');

module.exports = async function health(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await db.ensureReady();
    await db.getPool().query('SELECT 1');
    res.status(200).json({ ok:true, database:'connected', email:process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? 'configured' : 'not_configured', time:new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ ok:false, database:'unavailable', error:String(error.message || error) });
  }
};

