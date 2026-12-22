import { z } from "zod";

export const signupSchema = z
    .object({
        email: z
            .string()
            .trim()
            .min(1, "Введите email")
            .email("Некорректный email")
            .max(254, "Слишком длинный email"),
        password: z
            .string()
            .min(8, "Минимум 8 символов")
            .max(72, "Максимум 72 символа"),
        confirm: z.string(),
    })
    .refine((data) => data.password === data.confirm, {
        message: "Пароли не совпадают",
        path: ["confirm"],
    });