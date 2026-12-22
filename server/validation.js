const { z } = require("zod");

const courseSchema = z.object({
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().min (10).max(500),
    level: z.enum(["Начальный", "Средний", "Продвинутый"]),
    published: z.boolean()
}).strict();

const courseUpdateSchema = courseSchema.partial().strict();

function validate(schema, data) {
    const result = schema.safeParse(data);

    if (!result.success) {
        const error = new Error(
            result.error.issues
                .map(issue => `${issue.path.join(".")}: ${issue.message}`)
                .join("; ")
        );

        error.status = 422;
        throw error;
    }

    return result.data;
}

module.exports = {
    courseSchema,
    courseUpdateSchema,
    validate
};
