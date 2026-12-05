import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { query } from '../../config/db.js';
import { AppError } from '../utils/AppError.js';

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Missing token.', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const resUser = await query(
      'SELECT id, name, email, role, branch_id, is_active FROM users WHERE id = $1',
      [decoded.id]
    );
    const dbUser = resUser.rows[0];
    if (!dbUser) {
      return next(new AppError('User account no longer exists.', 401));
    }
    if (dbUser.is_active === false) {
      return next(new AppError('Account is deactivated. Please contact support.', 403));
    }

    req.user = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      branch_id: dbUser.branch_id || null,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired authentication token.', 401));
  }
};
