import { pool, query } from '../../config/db.js';

export const customersRepository = {
  async findAddressesByUserId(userId) {
    const res = await query(
      `SELECT * FROM customer_addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [userId]
    );
    return res.rows;
  },

  async findAddressById(id, userId) {
    const res = await query(
      `SELECT * FROM customer_addresses WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    return res.rows[0] || null;
  },

  async createAddress(userId, { label, address_line, latitude, longitude, is_default }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (is_default) {
        await client.query(`UPDATE customer_addresses SET is_default = FALSE WHERE user_id = $1`, [userId]);
      }
      const res = await client.query(
        `INSERT INTO customer_addresses (user_id, label, address_line, latitude, longitude, is_default)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, label || 'Home', address_line, latitude, longitude, Boolean(is_default)]
      );
      await client.query('COMMIT');
      return res.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async deleteAddress(id, userId) {
    const res = await query(
      `DELETE FROM customer_addresses WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, userId]
    );
    return res.rows[0] || null;
  },
};
