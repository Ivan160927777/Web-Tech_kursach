require("dotenv").config();
const app = require("./server/app");
const PORT = Number(process.env.PORT || 3000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET должен быть задан и содержать не менее 32 символов");
}
app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
    console.log(`Каталог курсов: http://localhost:${PORT}/#/items`);
    console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
