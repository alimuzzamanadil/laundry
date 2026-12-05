import { query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const notificationsController = {
  list: asyncHandler(async (req, res) => {
    const listRes = await query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );
    const unreadRes = await query(
      `SELECT COUNT(*)::int AS unread_count FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    res.status(200).json({
      success: true,
      unread_count: unreadRes.rows[0].unread_count,
      data: listRes.rows,
    });
  }),

  markRead: asyncHandler(async (req, res) => {
    const resUpdate = await query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!resUpdate.rows[0]) throw new AppError('Notification not found.', 404);
    res.status(200).json({ success: true, data: resUpdate.rows[0] });
  }),

  markAllRead: asyncHandler(async (req, res) => {
    await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`, [req.user.id]);
    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  }),
};
