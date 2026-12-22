const swaggerJsdoc = require("swagger-jsdoc");

const swaggerSpec = swaggerJsdoc({
    definition: {
        openapi: "3.0.3",
        info: {
            title: "Mini-LMS API",
            version: "2.1.0",
            description: "Mini-LMS MVP: роли TEACHER/STUDENT, курсы, модули, уроки, задания, сдачи и оценки. Все /api маршруты защищены JWT, права проверяются по роли и владению курсом."
        },
        servers: [{ url: "http://localhost:3000", description: "Локальный сервер" }],
        tags: [
            { name: "Auth", description: "Регистрация и вход" },
            { name: "Courses", description: "Курсы и подключение учеников" },
            { name: "Learning", description: "Модули, уроки, задания, сдачи и оценки" }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Сначала выполните POST /api/auth/login и вставьте полученный token."
                }
            },
            schemas: {
                Credentials: {
                    type: "object",
                    required: ["email", "password"],
                    properties: {
                        email: { type: "string", format: "email", example: "user@gmail.com" },
                        password: { type: "string", example: "12345" }
                    }
                },
                AuthResponse: {
                    type: "object",
                    properties: {
                        token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
                        user: {
                            type: "object",
                            properties: {
                                id: { type: "integer", example: 1 },
                                email: { type: "string", example: "user@gmail.com" }
                            }
                        }
                    }
                },
                CourseInput: {
                    type: "object",
                    required: ["title", "description", "level", "published"],
                    properties: {
                        title: { type: "string", minLength: 1, maxLength: 100, example: "Основы JavaScript" },
                        description: { type: "string", minLength: 10, maxLength: 500, example: "Переменные, функции, массивы и объекты." },
                        level: { type: "string", enum: ["Начальный", "Средний", "Продвинутый"] },
                        published: { type: "boolean", example: true }
                    }
                },
                Course: {
                    allOf: [
                        { $ref: "#/components/schemas/CourseInput" },
                        {
                            type: "object",
                            properties: {
                                id: { type: "integer", example: 1 },
                                ownerId: { type: "integer", example: 1 },
                                createdAt: { type: "string", format: "date-time" },
                                updatedAt: { type: "string", format: "date-time" }
                            }
                        }
                    ]
                },
                Error: {
                    type: "object",
                    properties: {
                        error: { type: "string", example: "Курс не найден" }
                    }
                }
            }
        },
        paths: {
            "/api/auth/signup": {
                post: {
                    tags: ["Auth"], summary: "Регистрация пользователя",
                    requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Credentials" } } } },
                    responses: {
                        "201": { description: "Пользователь создан; возвращён JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } } },
                        "409": { description: "Email уже зарегистрирован" },
                        "422": { description: "Некорректные данные" }
                    }
                }
            },
            "/api/auth/login": {
                post: {
                    tags: ["Auth"], summary: "Вход и получение JWT",
                    requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Credentials" } } } },
                    responses: {
                        "200": { description: "Успешный вход", content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } } },
                        "401": { description: "Неверный email или пароль" }
                    }
                }
            },
            "/api/courses": {
                get: {
                    tags: ["Courses"], summary: "Получить курсы текущего пользователя", security: [{ bearerAuth: [] }],
                    parameters: [
                        { in: "query", name: "q", schema: { type: "string" }, description: "Поиск по названию и описанию" },
                        { in: "query", name: "level", schema: { type: "string", enum: ["all", "Начальный", "Средний", "Продвинутый"] } },
                        { in: "query", name: "status", schema: { type: "string", enum: ["published", "draft"] } },
                        { in: "query", name: "limit", schema: { type: "integer", minimum: 1, maximum: 100, default: 100 } },
                        { in: "query", name: "offset", schema: { type: "integer", minimum: 0, default: 0 } }
                    ],
                    responses: {
                        "200": { description: "Массив курсов", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Course" } } } } },
                        "401": { description: "Нет токена или токен недействителен" }
                    }
                },
                post: {
                    tags: ["Courses"], summary: "Создать курс для текущего пользователя", security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } } } },
                    responses: {
                        "201": { description: "Курс создан", content: { "application/json": { schema: { $ref: "#/components/schemas/Course" } } } },
                        "401": { description: "Нет токена" }, "422": { description: "Ошибка валидации" }
                    }
                }
            },
            "/api/courses/{id}": {
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer", minimum: 1 } }],
                get: {
                    tags: ["Courses"], summary: "Получить свой курс", security: [{ bearerAuth: [] }],
                    responses: { "200": { description: "Курс найден", content: { "application/json": { schema: { $ref: "#/components/schemas/Course" } } } }, "401": { description: "Нет токена" }, "404": { description: "Курс не найден или принадлежит другому пользователю" } }
                },
                put: {
                    tags: ["Courses"], summary: "Полностью обновить свой курс", security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } } } },
                    responses: { "200": { description: "Курс обновлён" }, "401": { description: "Нет токена" }, "404": { description: "Курс не найден или принадлежит другому пользователю" } }
                },
                patch: {
                    tags: ["Courses"], summary: "Частично обновить свой курс", security: [{ bearerAuth: [] }],
                    requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, level: { type: "string", enum: ["Начальный", "Средний", "Продвинутый"] }, published: { type: "boolean" } }, minProperties: 1 } } } },
                    responses: { "200": { description: "Курс обновлён" }, "401": { description: "Нет токена" }, "404": { description: "Курс не найден или принадлежит другому пользователю" } }
                },
                delete: {
                    tags: ["Courses"], summary: "Удалить свой курс", security: [{ bearerAuth: [] }],
                    responses: { "204": { description: "Курс удалён" }, "401": { description: "Нет токена" }, "404": { description: "Курс не найден или принадлежит другому пользователю" } }
                }
            }
        }
    },
    apis: []
});


swaggerSpec.paths["/api/lessons"] = {
  get: { tags: ["Learning"], summary: "Получить уроки модуля", security: [{ bearerAuth: [] }], parameters: [{ in: "query", name: "moduleId", required: true, schema: { type: "integer" } }], responses: { "200": { description: "Список уроков" }, "401": { description: "Требуется JWT" } } },
  post: { tags: ["Learning"], summary: "Создать урок", security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["moduleId", "title", "content"], properties: { moduleId: { type: "integer" }, title: { type: "string" }, content: { type: "string" } } } } } }, responses: { "201": { description: "Урок создан" }, "403": { description: "Только учитель" } } }
};
swaggerSpec.paths["/api/assignments"] = {
  get: { tags: ["Learning"], summary: "Задания курса", security: [{ bearerAuth: [] }], parameters: [{ in: "query", name: "courseId", required: true, schema: { type: "integer" } }], responses: { "200": { description: "Список заданий" } } },
  post: { tags: ["Learning"], summary: "Создать задание", security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["courseId", "title", "description"], properties: { courseId: { type: "integer" }, title: { type: "string" }, description: { type: "string" } } } } } }, responses: { "201": { description: "Задание создано" }, "403": { description: "Только учитель" } } }
};
swaggerSpec.paths["/api/submissions"] = {
  get: { tags: ["Learning"], summary: "Работы текущего пользователя или учеников учителя", security: [{ bearerAuth: [] }], responses: { "200": { description: "Список сдач" } } },
  post: { tags: ["Learning"], summary: "Отправить решение задания", security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["assignmentId", "answer"], properties: { assignmentId: { type: "integer" }, answer: { type: "string" } } } } } }, responses: { "201": { description: "Ответ отправлен" }, "403": { description: "Только ученик" } } }
};
swaggerSpec.paths["/api/grades"] = {
  get: { tags: ["Learning"], summary: "Получить оценки", security: [{ bearerAuth: [] }], responses: { "200": { description: "Список оценок" } } },
  post: { tags: ["Learning"], summary: "Выставить оценку", security: [{ bearerAuth: [] }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["submissionId", "score"], properties: { submissionId: { type: "integer" }, score: { type: "number", minimum: 0, maximum: 100 }, comment: { type: "string" } } } } } }, responses: { "201": { description: "Оценка сохранена" }, "403": { description: "Только учитель" } } }
};

module.exports = swaggerSpec;
