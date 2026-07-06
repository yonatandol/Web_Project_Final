const express = require('express');
const { get, run } = require('../database/db');
const { requireLogin, requireAdmin } = require('./helpers');

const router = express.Router();

router.post('/ratings/create', requireLogin, async (req, res, next) => {
  try {
    const activityId = Number(req.body.activityId);
    const rating = Number(req.body.rating);
    const comment = (req.body.comment || '').trim();

    if (!activityId || !rating || rating < 1 || rating > 5) {
      req.session.message = { type: 'error', text: 'יש לבחור דירוג בין 1 ל-5.' };
      return res.redirect('/my-activities');
    }

    const registration = await get(
      'SELECT id FROM activity_registrations WHERE user_id = ? AND activity_id = ?',
      [req.session.user.id, activityId]
    );
    if (!registration) {
      req.session.message = { type: 'error', text: 'אפשר לדרג רק פעילות שנרשמת אליה.' };
      return res.redirect('/my-activities');
    }

    await run(
      `INSERT INTO activity_ratings (user_id, activity_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, activity_id)
       DO UPDATE SET rating = excluded.rating, comment = excluded.comment, created_at = CURRENT_TIMESTAMP`,
      [req.session.user.id, activityId, rating, comment]
    );
    req.session.message = { type: 'success', text: 'הדירוג נשמר. תודה!' };
    return res.redirect('/my-activities');
  } catch (error) {
    return next(error);
  }
});

router.post('/ratings/delete', requireAdmin, async (req, res, next) => {
  try {
    const ratingId = Number(req.body.ratingId);
    await run('DELETE FROM activity_ratings WHERE id = ?', [ratingId]);
    req.session.message = { type: 'success', text: 'הדירוג נמחק.' };
    return res.redirect('back');
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
