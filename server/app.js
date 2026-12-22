require("express-async-errors");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
//const swaggerDocument = require("./swagger");
const fs = require("node:fs");
const path = require("node:path");
const YAML = require("yaml");
const swaggerDocument = YAML.parse(
    fs.readFileSync(
        path.join(__dirname, "..", "openapi.yaml"),
        "utf8"
    )
);
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const prisma = require("./prisma");
const { AppError, errorHandler } = require("./errors");
const { authRequired } = require("./auth");
const { courseSchema, courseUpdateSchema, validate } = require("./validation");
const {email} = require("zod/v4");

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: "100kb" }));
app.use(morgan("dev"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument, { explorer: true, customSiteTitle: "Mini-LMS API" }));
app.get("/api-docs.json", (req, res) => res.json(swaggerDocument));
app.use(express.static(require("node:path").join(__dirname, "..")));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const parseId = value => {
  if (!/^[1-9]\d*$/.test(String(value))) {throw new AppError(400, "Некорректный id");}
  return Number(value);
};
const issueToken = user => jwt.sign({ email: user.email, role: user.role, username: user.username }, process.env.JWT_SECRET, {
  subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || "2h"
});
const publicUser = user => ({ id: user.id, email: user.email, username: user.username, role: user.role });
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {return next(new AppError(403, "Недостаточно прав для выполнения операции"));}
  next();
};
const getCourseAccess = async (courseId, user) => {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {throw new AppError(404, "Курс не найден");}
  if (user.role === "TEACHER") {
    if (course.ownerId !== user.id) {throw new AppError(404, "Курс не найден");}
    return { course, isTeacher: true };
  }
  if (user.role === "STUDENT") {
    const enrollment = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId, studentId: user.id } } });
    if (enrollment) {return { course, isTeacher: false };}
  }
  throw new AppError(403, "У вас нет доступа к этому курсу");
};
const getOwnedAssignment = async (id, user) => {
  const assignment = await prisma.assignment.findUnique({ where: { id }, include: { course: true } });
  if (!assignment) {throw new AppError(404, "Задание не найдено");}
  if (user.role === "TEACHER" && assignment.course.ownerId === user.id) {return assignment;}
  if (user.role === "STUDENT") {
    const e = await prisma.enrollment.findUnique({ where: { courseId_studentId: { courseId: assignment.courseId, studentId: user.id } } });
    if (e) {return assignment;}
  }
  throw new AppError(403, "Нет доступа к заданию");
};

app.post("/api/auth/signup", authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const username = String(req.body?.username || email.split("@")[0]).trim().toLowerCase();
    const password = String(req.body?.password || "");
    const role = String(req.body?.role || "STUDENT").toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {throw new AppError(422, "Укажите корректный email");}
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {throw new AppError(422, "Логин: 3–24 символа, латинские буквы, цифры и _");}
    if (!["TEACHER", "STUDENT"].includes(role)) {throw new AppError(422, "Выберите роль учителя или ученика");}
    if (password.length < 8 || password.length > 72) {throw new AppError(422, "Пароль должен содержать от 8 до 72 символов");}
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { email, username, role, passwordHash } });
    res.status(201).json({ token: issueToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === "P2002") {return next(new AppError(409, "Email или логин уже зарегистрирован"));}
    next(err);
  }
});
app.post("/api/auth/login", authLimiter, async (req, res, next) => {
  try {
    const login = String(req.body?.login || req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const user = await prisma.user.findFirst({ where: { OR: [{ email: login }, { username: login }] } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {throw new AppError(401, "Неверный логин/email или пароль");}
    res.json({ token: issueToken(user), user: publicUser(user) });
  } catch (err) { next(err); }
});
app.get("/api/auth/me", authRequired, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) {throw new AppError(401, "Пользователь не найден");}
  res.json(publicUser(user));
});

// Courses: teachers see/manage owned courses; students see enrolled courses only.
app.get("/api/courses", authRequired, async (req, res) => {
  const where = req.user.role === "TEACHER"
    ? { ownerId: req.user.id }
    : { enrollments: { some: { studentId: req.user.id } } };
  if (req.query.q) {where.OR = [{ title: { contains: String(req.query.q) } }, { description: { contains: String(req.query.q) } }];}
  if (req.query.level && req.query.level !== "all") {where.level = String(req.query.level);}
  if (req.query.status === "published") {where.published = true;}
  if (req.query.status === "draft" && req.user.role === "TEACHER") {where.published = false;}
  const courses = await prisma.course.findMany({ where, include: { _count: { select: { modules: true, assignments: true, enrollments: true } } }, orderBy: { id: "desc" } });
  res.json(courses);
});
app.post("/api/courses", authRequired, requireRole("TEACHER"), async (req, res) => {
  const data = validate(courseSchema, req.body);
  res.status(201).json(await prisma.course.create({ data: { ...data, ownerId: req.user.id } }));
});
app.get("/api/courses/:id", authRequired, async (req, res) => {
  const id = parseId(req.params.id);
  const { course } = await getCourseAccess(id, req.user);
  const data = await prisma.course.findUnique({ where: { id }, include: {
    modules: { orderBy: { position: "asc" }, include: { lessons: { orderBy: { position: "asc" } } } },
    assignments: { include: { submissions: req.user.role === "STUDENT" ? { where: { studentId: req.user.id }, include: { grade: true } } : false } },
    _count: { select: { enrollments: true } }
  } });
  res.json({ ...data, isOwner: course.ownerId === req.user.id });
});
app.patch("/api/courses/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id);
  const current = await prisma.course.findFirst({ where: { id, ownerId: req.user.id } });
  if (!current) {throw new AppError(404, "Курс не найден");}
  const data = validate(courseUpdateSchema, req.body);
  res.json(await prisma.course.update({ where: { id }, data }));
});
app.delete("/api/courses/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id);
  const result = await prisma.course.deleteMany({ where: { id, ownerId: req.user.id } });
  if (!result.count) {throw new AppError(404, "Курс не найден");}
  res.status(204).end();
});
app.post("/api/courses/:id/students", authRequired, requireRole("TEACHER"), async (req, res) => {
  const courseId = parseId(req.params.id);
  const course = await prisma.course.findFirst({ where: { id: courseId, ownerId: req.user.id } });
  if (!course) {throw new AppError(404, "Курс не найден");}
  const username = String(req.body?.username || email.split("@")[0]).trim().toLowerCase();
  const student = await prisma.user.findUnique({ where: { username } });
  if (!student || student.role !== "STUDENT") {throw new AppError(404, "Ученик с таким логином не найден");}
  const enrollment = await prisma.enrollment.upsert({
    where: { courseId_studentId: { courseId, studentId: student.id } },
    update: {}, create: { courseId, studentId: student.id }
  });
  res.status(201).json({ enrollment, student: publicUser(student) });
});
app.get("/api/courses/:id/students", authRequired, requireRole("TEACHER"), async (req, res) => {
  const courseId = parseId(req.params.id);
  if (!(await prisma.course.findFirst({ where: { id: courseId, ownerId: req.user.id } }))) {throw new AppError(404, "Курс не найден");}
  const rows = await prisma.enrollment.findMany({ where: { courseId }, include: { student: { select: { id: true, username: true, email: true } } } });
  res.json(rows.map(x => x.student));
});

// Modules and lessons
app.post("/api/courses/:id/modules", authRequired, requireRole("TEACHER"), async (req, res) => {
  const courseId = parseId(req.params.id);
  const c = await prisma.course.findFirst({ where: { id: courseId, ownerId: req.user.id } });
  if (!c) {throw new AppError(404, "Курс не найден");}
  const title = String(req.body?.title || "").trim();
  if (!title) {throw new AppError(422, "Введите название модуля");}
  res.status(201).json(await prisma.module.create({ data: { title, courseId, position: Number(req.body.position || 0) } }));
});
app.patch("/api/modules/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id);
  const m = await prisma.module.findUnique({ where: { id }, include: { course: true } });
  if (!m || m.course.ownerId !== req.user.id) {throw new AppError(404, "Модуль не найден");}
  res.json(await prisma.module.update({ where: { id }, data: { title: req.body.title, position: req.body.position } }));
});
app.delete("/api/modules/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id), m = await prisma.module.findUnique({ where: { id }, include: { course: true } });
  if (!m || m.course.ownerId !== req.user.id) {throw new AppError(404, "Модуль не найден");}
  await prisma.module.delete({ where: { id } }); res.status(204).end();
});
app.get("/api/lessons", authRequired, async (req, res) => {
  const moduleId = req.query.moduleId ? parseId(req.query.moduleId) : null;
  if (!moduleId) {throw new AppError(400, "Укажите moduleId");}
  const m = await prisma.module.findUnique({ where: { id: moduleId }, include: { course: true } });
  if (!m) {throw new AppError(404, "Модуль не найден");}
  await getCourseAccess(m.courseId, req.user);
  res.json(await prisma.lesson.findMany({ where: { moduleId }, orderBy: { position: "asc" } }));
});
app.post("/api/modules/:id/lessons", authRequired, requireRole("TEACHER"), async (req, res) => {
  const moduleId = parseId(req.params.id), m = await prisma.module.findUnique({ where: { id: moduleId }, include: { course: true } });
  if (!m || m.course.ownerId !== req.user.id) {throw new AppError(404, "Модуль не найден");}
  const title = String(req.body?.title || "").trim(), content = String(req.body?.content || "").trim();
  if (!title || !content) {throw new AppError(422, "Название и содержание урока обязательны");}
  res.status(201).json(await prisma.lesson.create({ data: { title, content, moduleId, position: Number(req.body.position || 0) } }));
});
app.get("/api/lessons/:id", authRequired, async (req, res) => {
  const id = parseId(req.params.id), lesson = await prisma.lesson.findUnique({ where: { id }, include: { module: true } });
  if (!lesson) {throw new AppError(404, "Урок не найден");}
  await getCourseAccess(lesson.module.courseId, req.user); res.json(lesson);
});
app.patch("/api/lessons/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id), lesson = await prisma.lesson.findUnique({ where: { id }, include: { module: { include: { course: true } } } });
  if (!lesson || lesson.module.course.ownerId !== req.user.id) {throw new AppError(404, "Урок не найден");}
  res.json(await prisma.lesson.update({ where: { id }, data: { title: req.body.title, content: req.body.content, position: req.body.position } }));
});
app.delete("/api/lessons/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id), lesson = await prisma.lesson.findUnique({ where: { id }, include: { module: { include: { course: true } } } });
  if (!lesson || lesson.module.course.ownerId !== req.user.id) {throw new AppError(404, "Урок не найден");}
  await prisma.lesson.delete({ where: { id } }); res.status(204).end();
});

// Collection endpoints for the MVP API (in addition to nested convenience routes).
app.post("/api/lessons", authRequired, requireRole("TEACHER"), async (req, res) => {
  const moduleId = parseId(req.body?.moduleId);
  const m = await prisma.module.findUnique({ where: { id: moduleId }, include: { course: true } });
  if (!m || m.course.ownerId !== req.user.id) {throw new AppError(404, "Модуль не найден");}
  const title = String(req.body?.title || "").trim(), content = String(req.body?.content || "").trim();
  if (!title || !content) {throw new AppError(422, "Название и содержание урока обязательны");}
  res.status(201).json(await prisma.lesson.create({ data: { title, content, moduleId, position: Number(req.body.position || 0) } }));
});
app.post("/api/assignments", authRequired, requireRole("TEACHER"), async (req, res) => {
  const courseId = parseId(req.body?.courseId);
  if (!(await prisma.course.findFirst({ where: { id: courseId, ownerId: req.user.id } }))) {throw new AppError(404, "Курс не найден");}
  const title = String(req.body?.title || "").trim(), description = String(req.body?.description || "").trim();
  if (!title || !description) {throw new AppError(422, "Название и описание задания обязательны");}
  res.status(201).json(await prisma.assignment.create({ data: { title, description, courseId, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null, lessonId: req.body.lessonId ? parseId(req.body.lessonId) : null } }));
});
app.post("/api/submissions", authRequired, requireRole("STUDENT"), async (req, res) => {
  const assignment = await getOwnedAssignment(parseId(req.body?.assignmentId), req.user);
  const answer = String(req.body?.answer || "").trim();
  if (!answer) {throw new AppError(422, "Введите ответ на задание");}
  res.status(201).json(await prisma.submission.upsert({
    where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: req.user.id } },
    update: { answer, status: "SUBMITTED", submittedAt: new Date() },
    create: { assignmentId: assignment.id, studentId: req.user.id, answer }
  }));
});
app.post("/api/grades", authRequired, requireRole("TEACHER"), async (req, res) => {
  const submissionId = parseId(req.body?.submissionId);
  const submission = await prisma.submission.findUnique({ where: { id: submissionId }, include: { assignment: { include: { course: true } } } });
  if (!submission || submission.assignment.course.ownerId !== req.user.id) {throw new AppError(404, "Работа не найдена");}
  const score = Number(req.body?.score), comment = String(req.body?.comment || "");
  if (!Number.isFinite(score) || score < 0 || score > 100) {throw new AppError(422, "Оценка должна быть от 0 до 100");}
  const grade = await prisma.grade.upsert({ where: { submissionId }, update: { score, comment, gradedAt: new Date() }, create: { submissionId, score, comment } });
  await prisma.submission.update({ where: { id: submissionId }, data: { status: "GRADED" } });
  res.status(201).json(grade);
});

// Assignments and submissions
app.get("/api/assignments", authRequired, async (req, res) => {
  const courseId = req.query.courseId ? parseId(req.query.courseId) : null;
  if (!courseId) {throw new AppError(400, "Укажите courseId");}
  await getCourseAccess(courseId, req.user);
  res.json(await prisma.assignment.findMany({ where: { courseId }, include: { submissions: req.user.role === "STUDENT" ? { where: { studentId: req.user.id }, include: { grade: true } } : false } }));
});
app.post("/api/courses/:id/assignments", authRequired, requireRole("TEACHER"), async (req, res) => {
  const courseId = parseId(req.params.id);
  if (!(await prisma.course.findFirst({ where: { id: courseId, ownerId: req.user.id } }))) {throw new AppError(404, "Курс не найден");}
  const title = String(req.body?.title || "").trim(), description = String(req.body?.description || "").trim();
  if (!title || !description) {throw new AppError(422, "Название и описание задания обязательны");}
  res.status(201).json(await prisma.assignment.create({ data: { title, description, courseId, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null, lessonId: req.body.lessonId ? parseId(req.body.lessonId) : null } }));
});
app.patch("/api/assignments/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id), a = await prisma.assignment.findUnique({ where: { id }, include: { course: true } });
  if (!a || a.course.ownerId !== req.user.id) {throw new AppError(404, "Задание не найдено");}
  res.json(await prisma.assignment.update({ where: { id }, data: { title: req.body.title, description: req.body.description, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null } }));
});
app.delete("/api/assignments/:id", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id), a = await prisma.assignment.findUnique({ where: { id }, include: { course: true } });
  if (!a || a.course.ownerId !== req.user.id) {throw new AppError(404, "Задание не найдено");}
  await prisma.assignment.delete({ where: { id } }); res.status(204).end();
});
app.post("/api/assignments/:id/submissions", authRequired, requireRole("STUDENT"), async (req, res) => {
  const assignment = await getOwnedAssignment(parseId(req.params.id), req.user);
  const answer = String(req.body?.answer || "").trim();
  if (!answer) {throw new AppError(422, "Введите ответ на задание");}
  const submission = await prisma.submission.upsert({
    where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: req.user.id } },
    update: { answer, status: "SUBMITTED", submittedAt: new Date() },
    create: { assignmentId: assignment.id, studentId: req.user.id, answer }
  });
  res.status(201).json(submission);
});
app.get("/api/submissions", authRequired, async (req, res) => {
  if (req.user.role === "STUDENT") {
    return res.json(await prisma.submission.findMany({ where: { studentId: req.user.id }, include: { assignment: true, grade: true }, orderBy: { submittedAt: "desc" } }));
  }
  res.json(await prisma.submission.findMany({ where: { assignment: { course: { ownerId: req.user.id } } }, include: { assignment: true, student: { select: { id: true, username: true, email: true } }, grade: true }, orderBy: { submittedAt: "desc" } }));
});
app.get("/api/assignments/:id/submissions", authRequired, async (req, res) => {
  const assignment = await getOwnedAssignment(parseId(req.params.id), req.user);
  if (req.user.role === "STUDENT") {return res.json(await prisma.submission.findMany({ where: { assignmentId: assignment.id, studentId: req.user.id }, include: { grade: true } }));}
  res.json(await prisma.submission.findMany({ where: { assignmentId: assignment.id }, include: { student: { select: { username: true, email: true } }, grade: true } }));
});
app.post("/api/submissions/:id/grade", authRequired, requireRole("TEACHER"), async (req, res) => {
  const id = parseId(req.params.id);
  const submission = await prisma.submission.findUnique({ where: { id }, include: { assignment: { include: { course: true } } } });
  if (!submission || submission.assignment.course.ownerId !== req.user.id) {throw new AppError(404, "Работа не найдена");}
  const score = Number(req.body?.score), comment = String(req.body?.comment || "");
  if (!Number.isFinite(score) || score < 0 || score > 100) {throw new AppError(422, "Оценка должна быть от 0 до 100");}
  const grade = await prisma.grade.upsert({ where: { submissionId: id }, update: { score, comment, gradedAt: new Date() }, create: { submissionId: id, score, comment } });
  await prisma.submission.update({ where: { id }, data: { status: "GRADED" } });
  res.json(grade);
});
app.get("/api/grades", authRequired, async (req, res) => {
  const where = req.user.role === "STUDENT" ? { submission: { studentId: req.user.id } } : { submission: { assignment: { course: { ownerId: req.user.id } } } };
  res.json(await prisma.grade.findMany({ where, include: { submission: { include: { assignment: true, student: { select: { username: true } } } } } }));
});

app.use("/api", (req, res, next) => next(new AppError(404, "API route not found")));
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {return next(new AppError(400, "Некорректный JSON"));}
  next(err);
});
app.use(errorHandler);
module.exports = app;
