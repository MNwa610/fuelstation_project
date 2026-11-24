import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/httpError.js";

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new HttpError(500, "JWT_SECRET не задан");
  }

  return jwt.sign(
    { userId: user.id, role: user.role, email: user.email },
    secret,
    { expiresIn: "7d" }
  );
}

export async function register({ email, password, fullName }) {
  const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (existing || email === "admin@gazprom.ru") {
    throw new HttpError(409, "Email уже зарегистрирован");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName,
      role: "USER",
    },
  }).catch((error) => {
    if (error.code === "P2002") throw new HttpError(409, "Email уже зарегистрирован");
    throw error;
  });

  return toPublicUser(user);
}

export async function login({ email, password }) {
  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (!user) {
    throw new HttpError(401, "Неверный email или пароль");
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new HttpError(401, "Неверный email или пароль");
  }

  return {
    token: signToken(user),
    user: toPublicUser(user),
  };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError(404, "Пользователь не найден");
  }
  return toPublicUser(user);
}
