import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';

export interface AuthPayload {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: 'USER' | 'ADMIN';
  };
}

function signToken(user: { id: number; email: string; role: 'USER' | 'ADMIN' }): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, env.jwtSecret, {
    expiresIn: '24h',
  });
}

/**
 * Register a new standard user. Any client-supplied role is ignored.
 */
export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const created = await prisma.user.create({
    data: {
      name: input.name,
      email,
      passwordHash,
      role: 'USER',
    },
  });

  const user = {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
  };

  return {
    token: signToken(user),
    user,
  };
}

/**
 * Authenticate an existing user by email and password.
 */
export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const email = input.email.toLowerCase();
  const found = await prisma.user.findUnique({ where: { email } });
  if (!found) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(input.password, found.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = {
    id: found.id,
    name: found.name,
    email: found.email,
    role: found.role,
  };

  return {
    token: signToken(user),
    user,
  };
}
