class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || 500;

    if (status === 500) {
        console.error(err);
    }

    res.status(status).json({
        error: status === 500
            ? "Внутренняя ошибка сервера"
            : err.message
    });
}

module.exports = { AppError, errorHandler };