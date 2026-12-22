const request = require("supertest");
const app = require("../server/app");
const prisma = require("../server/prisma");

let tokenA;
let tokenB;
let courseId;
let studentToken;

beforeAll(async () => {
    const student = await request(app)
        .post("/api/auth/signup")
        .send({
            email: "student@example.com",
            username: "student",
            role: "STUDENT",
            password: "password123"
        });

    expect(student.status).toBe(201);
    studentToken = student.body.token;
    await prisma.course.deleteMany();
    await prisma.user.deleteMany();
    const a = await request(app).post("/api/auth/signup").send({ email: "alice@example.com", username: "alice", role: "TEACHER", password: "password123" });
    expect(a.status).toBe(201);
    tokenA = a.body.token;
    const b = await request(app).post("/api/auth/signup").send({ email: "bob@example.com", username: "bob", role: "TEACHER", password: "password123" });
    expect(b.status).toBe(201);
    tokenB = b.body.token;
});
afterAll(async () => {
    await prisma.$disconnect();
});

test("защищённый список без токена возвращает 401", async () => {
    const response = await request(app).get("/api/courses");
    expect(response.status).toBe(401);
});
test("регистрация и вход выдают JWT", async () => {
    const response = await request(app).post("/api/auth/login")
        .send({ email: "alice@example.com", username: "alice", role: "TEACHER", password: "password123" });
    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
});
test("пользователь не может получить чужой курс", async () => {
    const created = await request(app).post("/api/courses")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ title: "Мой курс", description: "Описание моего учебного курса", level: "Начальный", published: true });
    expect(created.status).toBe(201);
    courseId = created.body.id;
    const foreign = await request(app).get(`/api/courses/${courseId}`)
        .set("Authorization", `Bearer ${tokenB}`);
    expect(foreign.status).toBe(404);
});
test("ученик не может создавать курсы", async () => {
    const response = await request(app)
        .post("/api/courses")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
            title: "Тестовый курс",
            description: "Описание тестового курса",
            level: "Начальный",
            published: true
        });

    expect(response.status).toBe(403);
});

test("курс с некорректными данными не создаётся", async () => {
    const response = await request(app)
        .post("/api/courses")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
            title: "",
            description: "Коротко",
            level: "Неизвестный",
            published: true
        });

    expect(response.status).toBe(422);
});

test("повторная регистрация с тем же email отклоняется", async () => {
    const response = await request(app)
        .post("/api/auth/signup")
        .send({
            email: "alice@example.com",
            username: "alice_new",
            role: "STUDENT",
            password: "password123"
        });

    expect(response.status).toBe(409);
});