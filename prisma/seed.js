require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();


const DEMO_EMAIL = "user@gmail.com";
const DEMO_PASSWORD = "12345678";
const DEMO_USERNAME = "user";

const legacyCourses = [
    { title: "Обновлённый курс JavaScript", description: "Переменные, функции, массивы и объекты.", level: "Начальный", published: true },
    { title: "HTML и CSS с нуля", description: "Структура страницы и адаптивная вёрстка.", level: "Начальный", published: true },
    { title: "Асинхронный JavaScript", description: "Promise, async/await, Fetch и AbortController.", level: "Средний", published: true },
    { title: "Основы TypeScript", description: "Типы, интерфейсы и безопасный JavaScript.", level: "Средний", published: true },
    { title: "React: первые шаги", description: "Компоненты, props и состояние.", level: "Начальный", published: true },
    { title: "HTTP и REST API", description: "Методы HTTP, статусы и заголовки.", level: "Средний", published: true },
    { title: "Основы SQL", description: "SELECT, WHERE, JOIN и сортировка.", level: "Начальный", published: true },
    { title: "Проектирование баз данных", description: "Связи, нормализация и ключи.", level: "Продвинутый", published: false },
    { title: "Git для командной работы", description: "Ветки, коммиты и pull request.", level: "Начальный", published: true },
    { title: "Тестирование веб-приложений", description: "Модульные и интеграционные тесты.", level: "Средний", published: true },
    { title: "Node.js и сервер", description: "Создание API на стороне сервера.", level: "Средний", published: true },
    { title: "Безопасность веба", description: "Валидация данных и базовые угрозы.", level: "Продвинутый", published: false },
    { title: "Алгоритмы и структуры данных", description: "Списки, стеки, очереди и сложность.", level: "Продвинутый", published: true },
    { title: "Доступность интерфейсов", description: "Семантика HTML и клавиатурная навигация.", level: "Средний", published: true },
    { title: "Деплой веб-приложения", description: "Подготовка проекта к публикации.", level: "Средний", published: false },
    { title: "Обновление курса", description: "Какой-то новый курс для проверки работоспособности. Сделано по приколу", level: "Средний", published: true }
];

async function main() {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    const user = await prisma.user.upsert({
        where: { email: DEMO_EMAIL },
        update: { passwordHash, username: DEMO_USERNAME, role: "TEACHER" },
        create: { email: DEMO_EMAIL, username: DEMO_USERNAME, role: "TEACHER", passwordHash }
    });

    let created = 0;
    let updated = 0;

    // Seed можно запускать повторно: курсы не дублируются.
    // Если курс с таким названием уже есть у demo-пользователя, обновляем его поля.
    for (const course of legacyCourses) {
        const existing = await prisma.course.findFirst({
            where: { ownerId: user.id, title: course.title },
            select: { id: true }
        });

        if (existing) {
            await prisma.course.update({ where: { id: existing.id }, data: course });
            updated += 1;
        } else {
            await prisma.course.create({ data: { ...course, ownerId: user.id } });
            created += 1;
        }
    }

    console.log("Seed успешно выполнен.");
    console.log(`Пользователь: ${DEMO_EMAIL} (логин: ${DEMO_USERNAME}, роль: учитель)`);
    console.log(`Пароль для локальной демонстрации: ${DEMO_PASSWORD}`);
    console.log(`Курсов добавлено: ${created}; обновлено: ${updated}; всего в seed: ${legacyCourses.length}.`);
}

main()
    .catch((error) => {
        console.error("Ошибка seed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
