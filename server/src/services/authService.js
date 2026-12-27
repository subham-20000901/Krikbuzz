import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SALT_ROUNDS = 10;

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

export async function signup({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, 'Email is already registered');
  }

  // Passwords are always hashed with bcrypt; signup never accepts a role from the client.
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'fan',
    });
    return { token: signToken(user), user: toPublicUser(user) };
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'Email is already registered');
    }
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+password'
  );
  // Compare even for unknown emails only conceptually; message stays generic to avoid enumeration.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function findUserById(userId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, 'User no longer exists');
  return user;
}

/**
 * Idempotently provision the local admin account from environment variables so
 * admin simulation endpoints are testable without hand-editing MongoDB.
 */
export async function ensureAdminUser() {
  const email = env.adminEmail.trim().toLowerCase();
  const password = env.adminPassword;
  if (!email || !password) return;

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  await User.findOneAndUpdate(
    { email },
    { $set: { role: 'admin', name: 'Krikbuzz Admin', password: hashedPassword } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}
