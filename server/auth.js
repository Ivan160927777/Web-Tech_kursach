const jwt = require("jsonwebtoken");
const { AppError } = require("./errors");

function authRequired(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
        return next(new AppError(401, "Требуется Bearer-токен"));
    }
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { id: Number(payload.sub), email: payload.email, role: payload.role || "STUDENT", username: payload.username || "" };
        if (!Number.isInteger(req.user.id) || req.user.id < 1) {
            throw new Error("Invalid subject");
        }
        next();
    } catch {
        next(new AppError(403, "Недействительный или просроченный токен"));
    }
}
module.exports = { authRequired };
