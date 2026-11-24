import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().max(254).email("Некорректный email").transform((value) => value.toLowerCase()),
  password: z.string().min(6, "Пароль не короче 6 символов").refine((value) => Buffer.byteLength(value) <= 72, "Пароль слишком длинный"),
  fullName: z.string().trim().min(1, "Укажите имя").max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().max(254).email("Некорректный email").transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Укажите пароль").refine((value) => Buffer.byteLength(value) <= 72, "Пароль слишком длинный"),
});
