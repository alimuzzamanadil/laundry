import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authRepository } from './auth.repository.js';
import { AppError } from '../../shared/utils/AppError.js';
import { env } from '../../config/env.js';

export const authService = {
  async register({ name, email, password, phone, role = 'CUSTOMER', address }) {
    const existing = await authRepository.findByEmail(email);
    if (existing) {
      throw new AppError('Email is already registered.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Public self-registration is restricted to CUSTOMER or SHOP_OWNER
    const allowedRole = ['CUSTOMER', 'SHOP_OWNER'].includes(role) ? role : 'CUSTOMER';

    const user = await authRepository.create({
      name,
      email,
      passwordHash,
      phone,
      role: allowedRole,
      address,
    });

    const token = this.generateToken(user);
    return { user, token };
  },

  async login({ email, password }) {
    const user = await authRepository.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (user.is_active === false) {
      throw new AppError('Account is deactivated. Contact administrator.', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      branch_id: user.branch_id || null,
      is_active: user.is_active,
    };

    const token = this.generateToken(safeUser);
    return { user: safeUser, token };
  },

  generateToken(user) {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        branch_id: user.branch_id || null,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
  },
};
