const express = require('express');
const { get, run } = require('../database/db');
const { requireLogin } = require('./helpers');

const router = express.Router();

router.post('/community-posts/create', requireLogin, async (req, res, next) => {
  try {
    const { postType, content } = req.body;
    const allowedTypes = ['שאלה', 'עדכון', 'בקשה', 'מציאה/אבידה'];

    if (!postType || !content || !allowedTypes.includes(postType) || !content.trim()) {
      req.session.message = { type: 'error', text: 'יש לבחור סוג הודעה ולכתוב תוכן.' };
      return res.redirect('/community');
    }

    await run(
      'INSERT INTO community_posts (user_id, post_type, content) VALUES (?, ?, ?)',
      [req.session.user.id, postType, content.trim()]
    );
    req.session.message = { type: 'success', text: 'ההודעה פורסמה בהצלחה.' };
    return res.redirect('/community');
  } catch (error) {
    return next(error);
  }
});

router.post('/community-posts/delete', requireLogin, async (req, res, next) => {
  try {
    const postId = Number(req.body.postId);
    const post = await get('SELECT * FROM community_posts WHERE id = ?', [postId]);

    if (!post) {
      req.session.message = { type: 'error', text: 'ההודעה לא נמצאה.' };
      return res.redirect('/community');
    }

    if (post.user_id !== req.session.user.id && req.session.user.role !== 'admin') {
      req.session.message = { type: 'error', text: 'אפשר למחוק רק הודעות שפרסמת בעצמך (אלא אם אתה מנהל).' };
      return res.redirect('/community');
    }

    await run('DELETE FROM community_posts WHERE id = ?', [postId]);
    req.session.message = { type: 'success', text: 'ההודעה נמחקה.' };
    return res.redirect('/community');
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
