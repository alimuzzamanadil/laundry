import { pool, query } from '../../config/db.js';

const SHOP_SERVICES_SELECT = `
  COALESCE(
    (
      SELECT json_agg(
        json_build_object(
          'id', ss.id,
          'service_id', ss.service_id,
          'name', s.name,
          'category', s.category,
          'unit_type', s.unit_type,
          'price', ss.price::float8,
          'turnaround', ss.turnaround,
          'min_quantity', ss.min_quantity::float8,
          'processing_hours', ss.processing_hours,
          'daily_capacity', ss.daily_capacity,
          'is_temporarily_unavailable', ss.is_temporarily_unavailable
        )
        ORDER BY s.name ASC
      )
      FROM shop_services ss
      JOIN services s ON ss.service_id = s.id
      WHERE ss.shop_id = sh.id AND ss.is_active = TRUE
    ),
    '[]'::json
  ) AS services
`;

export const shopsRepository = {
  async findAll({ serviceId, search, area, minRating } = {}) {
    let sql = `
      SELECT sh.*, ${SHOP_SERVICES_SELECT}
      FROM shops sh
      WHERE sh.status = 'APPROVED' AND sh.is_active = TRUE
    `;
    const params = [];

    if (serviceId) {
      params.push(serviceId);
      sql += ` AND EXISTS (
        SELECT 1 FROM shop_services ss2
        WHERE ss2.shop_id = sh.id AND ss2.service_id = $${params.length} AND ss2.is_active = TRUE
      )`;
    }

    if (area) {
      params.push(area);
      sql += ` AND (LOWER(COALESCE(sh.area, '')) = LOWER($${params.length}) OR sh.location ILIKE '%' || $${params.length} || '%')`;
    }

    if (minRating !== undefined && minRating !== '' && !Number.isNaN(Number(minRating))) {
      params.push(Number(minRating));
      sql += ` AND sh.rating >= $${params.length}`;
    }

    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (sh.name ILIKE $${params.length} OR sh.location ILIKE $${params.length} OR COALESCE(sh.area, '') ILIKE $${params.length})`;
    }

    sql += ' ORDER BY sh.rating DESC, sh.created_at DESC';
    const res = await query(sql, params);
    return res.rows;
  },

  async findById(shopId) {
    const res = await query(
      `SELECT sh.*, ${SHOP_SERVICES_SELECT}
       FROM shops sh
       WHERE sh.id = $1 AND sh.status = 'APPROVED' AND sh.is_active = TRUE`,
      [shopId]
    );
    return res.rows[0] || null;
  },

  async findByOwnerId(ownerId) {
    const res = await query(
      `SELECT sh.*, b.name AS branch_name, ${SHOP_SERVICES_SELECT}
       FROM shops sh
       LEFT JOIN branches b ON sh.branch_id = b.id
       WHERE sh.owner_id = $1
       ORDER BY sh.created_at DESC
       LIMIT 1`,
      [ownerId]
    );
    return res.rows[0] || null;
  },

  async findOrdersByShopId(shopId, { search, status, date } = {}) {
    const params = [shopId];
    let filters = '';
    if (status) {
      params.push(status);
      filters += ` AND o.status = $${params.length}`;
    }
    if (date) {
      params.push(date);
      filters += ` AND (o.pickup_date::date = $${params.length}::date OR o.delivery_date::date = $${params.length}::date)`;
    }
    if (search) {
      params.push(`%${search}%`);
      filters += ` AND (o.id::text ILIKE $${params.length} OR u.name ILIKE $${params.length})`;
    }

    const res = await query(
      `SELECT o.*,
              u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              b.name AS branch_name, b.phone AS branch_phone,
              COALESCE(
                (
                  SELECT json_agg(
                    json_build_object(
                      'service_id', oi.service_id,
                      'name', s.name,
                      'unit_type', s.unit_type,
                      'quantity', oi.quantity::float8,
                      'unit_price', oi.unit_price::float8,
                      'subtotal', oi.subtotal::float8
                    )
                  )
                  FROM order_items oi
                  JOIN services s ON oi.service_id = s.id
                  WHERE oi.order_id = o.id
                ),
                '[]'::json
              ) AS items
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN branches b ON o.branch_id = b.id
       WHERE o.shop_id = $1 ${filters}
       ORDER BY o.created_at DESC`,
      params
    );
    return res.rows;
  },

  async updateShopOrderStatus(shopId, orderId, status, notes, changedBy) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE orders
         SET status = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND shop_id = $3
         RETURNING *`,
        [status, orderId, shopId]
      );
      if (!res.rows[0]) {
        await client.query('ROLLBACK');
        return null;
      }

      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, status, notes || `Updated by shop owner to ${status}`, changedBy]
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

  async findServicePrice(shopId, serviceId) {
    const res = await query(
      `SELECT price FROM shop_services
       WHERE shop_id = $1 AND service_id = $2 AND is_active = TRUE`,
      [shopId, serviceId]
    );
    return res.rows[0] || null;
  },

  async createWithServices({
    ownerId,
    branchId = null,
    name,
    tagline,
    description,
    location,
    area,
    phone,
    hours,
    turnaround,
    deliveryFee,
    latitude = null,
    longitude = null,
    services = [],
    newServices = [],
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const shopRes = await client.query(
        `INSERT INTO shops (owner_id, branch_id, name, tagline, description, location, area, phone, hours, turnaround, delivery_fee, latitude, longitude, badge, status, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'New Partner', 'PENDING', FALSE)
         RETURNING *`,
        [
          ownerId,
          branchId,
          name,
          tagline || null,
          description || null,
          location,
          area || null,
          phone,
          hours || '8:00 AM - 9:00 PM',
          turnaround || '24 hrs',
          deliveryFee ?? 0,
          latitude,
          longitude,
        ]
      );
      const shop = shopRes.rows[0];

      for (const srv of services) {
        await client.query(
          `INSERT INTO shop_services (shop_id, service_id, price, turnaround)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (shop_id, service_id) DO UPDATE SET price = EXCLUDED.price, turnaround = EXCLUDED.turnaround`,
          [shop.id, srv.service_id, srv.price, srv.turnaround || turnaround || '24 hrs']
        );
      }

      for (const ns of newServices) {
        const existingRes = await client.query(
          `SELECT id FROM services WHERE LOWER(name) = LOWER($1) LIMIT 1`,
          [ns.name.trim()]
        );

        let serviceId;
        if (existingRes.rows[0]) {
          serviceId = existingRes.rows[0].id;
        } else {
          const createdSrv = await client.query(
            `INSERT INTO services (name, description, price_per_unit, unit_type, category, is_active)
             VALUES ($1, $2, $3, $4, $5, FALSE)
             RETURNING id`,
            [
              ns.name.trim(),
              ns.description || `${ns.name.trim()} service`,
              ns.price,
              ns.unit_type || 'PIECE',
              (ns.category || 'GENERAL').toUpperCase(),
            ]
          );
          serviceId = createdSrv.rows[0].id;
        }

        await client.query(
          `INSERT INTO shop_services (shop_id, service_id, price, turnaround)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (shop_id, service_id) DO UPDATE SET price = EXCLUDED.price, turnaround = EXCLUDED.turnaround`,
          [shop.id, serviceId, ns.price, ns.turnaround || turnaround || '24 hrs']
        );
      }

      await client.query('COMMIT');
      return this.findByOwnerId(ownerId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updateShopProfile(shopId, data) {
    const res = await query(
      `UPDATE shops
       SET name = COALESCE($2, name),
           tagline = COALESCE($3, tagline),
           description = COALESCE($4, description),
           location = COALESCE($5, location),
           area = COALESCE($6, area),
           phone = COALESCE($7, phone),
           hours = COALESCE($8, hours),
           turnaround = COALESCE($9, turnaround),
           delivery_fee = COALESCE($10, delivery_fee),
           latitude = COALESCE($11, latitude),
           longitude = COALESCE($12, longitude),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [
        shopId,
        data.name ?? null,
        data.tagline ?? null,
        data.description ?? null,
        data.location ?? null,
        data.area ?? null,
        data.phone ?? null,
        data.hours ?? null,
        data.turnaround ?? null,
        data.delivery_fee ?? null,
        data.latitude ?? null,
        data.longitude ?? null,
      ]
    );
    return res.rows[0] || null;
  },

  async upsertShopService(
    shopId,
    {
      service_id,
      name,
      description,
      category,
      unit_type,
      price,
      turnaround,
      min_quantity = 1,
      processing_hours = 24,
      daily_capacity = null,
      is_temporarily_unavailable = false,
    }
  ) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      let targetServiceId = service_id;

      if (!targetServiceId) {
        if (!name) throw new Error('Either service_id or name is required.');
        const existing = await client.query(
          `SELECT id FROM services WHERE LOWER(name) = LOWER($1) LIMIT 1`,
          [name.trim()]
        );
        if (existing.rows[0]) {
          targetServiceId = existing.rows[0].id;
        } else {
          const created = await client.query(
            `INSERT INTO services (name, description, price_per_unit, unit_type, category, is_active)
             VALUES ($1, $2, $3, $4, $5, TRUE)
             RETURNING id`,
            [name.trim(), description || `${name.trim()} service`, price, unit_type || 'PIECE', (category || 'GENERAL').toUpperCase()]
          );
          targetServiceId = created.rows[0].id;
        }
      }

      const res = await client.query(
        `INSERT INTO shop_services (
           shop_id, service_id, price, turnaround, min_quantity, processing_hours, daily_capacity, is_temporarily_unavailable, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
         ON CONFLICT (shop_id, service_id)
         DO UPDATE SET
           price = EXCLUDED.price,
           turnaround = EXCLUDED.turnaround,
           min_quantity = EXCLUDED.min_quantity,
           processing_hours = EXCLUDED.processing_hours,
           daily_capacity = EXCLUDED.daily_capacity,
           is_temporarily_unavailable = EXCLUDED.is_temporarily_unavailable,
           is_active = TRUE
         RETURNING *`,
        [
          shopId,
          targetServiceId,
          price,
          turnaround || '24 hrs',
          min_quantity ?? 1,
          processing_hours ?? 24,
          daily_capacity ?? null,
          Boolean(is_temporarily_unavailable),
        ]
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

  async deactivateShopService(shopId, serviceId) {
    const res = await query(
      `UPDATE shop_services
       SET is_active = FALSE
       WHERE shop_id = $1 AND service_id = $2
       RETURNING *`,
      [shopId, serviceId]
    );
    return res.rows[0] || null;
  },

  async findReviewsByShopId(shopId) {
    const res = await query(
      `SELECT r.id, r.shop_id, r.order_id, r.rating, r.comment, r.created_at,
              u.name AS customer_name
       FROM shop_reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.shop_id = $1
       ORDER BY r.created_at DESC`,
      [shopId]
    );
    return res.rows;
  },

  async createReview({ shopId, userId, orderId, rating, comment }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const inserted = await client.query(
        `INSERT INTO shop_reviews (shop_id, user_id, order_id, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [shopId, userId, orderId, rating, comment || null]
      );

      await client.query(
        `UPDATE shops
         SET rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM shop_reviews WHERE shop_id = $1),
             review_count = (SELECT COUNT(*)::int FROM shop_reviews WHERE shop_id = $1),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [shopId]
      );

      await client.query('COMMIT');
      return inserted.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
