import type {
    ErrorRequestHandler,
    NextFunction,
    Request,
    Response,
} from "express";
import AppError from "../utils/AppError";

const globalErrorHandler: ErrorRequestHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = 500;
    let message = "Internal server error!";

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    } else if (err?.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Token has expired!";
    } else if (
        err?.name === "JsonWebTokenError" ||
        err?.name === "NotBeforeError"
    ) {
        statusCode = 401;
        message = "Missing/Invalid token!";
    } else if (err?.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON in request body!";
    } else if (typeof err?.code === "string") {
        switch (err.code) {
            case "23505":
                statusCode = 409;
                message =
                    err.detail ||
                    "Duplicate value violates a unique constraint!";
                break;
            case "23503":
                statusCode = 400;
                message = "Referenced record does not exist!";
                break;
            case "23502":
                statusCode = 400;
                message = `Missing required field${err.column ? `: ${err.column}` : ""}!`;
                break;
            case "22P02":
                statusCode = 400;
                message = "Invalid input format!";
                break;
        }
    } else if (
        typeof err?.statusCode === "number" &&
        err.statusCode >= 400 &&
        err.statusCode < 600
    ) {
        statusCode = err.statusCode;
        message = err.message || message;
    }

    if (statusCode >= 500) {
        console.error("[GlobalErrorHandler]", err);
    }

    const isProduction = process.env.NODE_ENV === "production";

    res.status(statusCode).json({
        success: false,
        message,
    });
};

export default globalErrorHandler;
