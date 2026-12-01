import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import type { JwtPayload } from "jsonwebtoken";
import AppError from "../../utils/AppError";

const createNewBooking = async (req: Request, res: Response) => {
    try {
        const payload = req.body;
        const user = req.user;

        const result = await bookingService.createBookingIntoDB(
            payload,
            user as JwtPayload,
        );

        return res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result,
        });
    } catch (error: unknown) {
        const statusCode = error instanceof AppError ? error.statusCode : 500;

        const message =
            error instanceof Error ? error.message : "Internal server error!";

        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};

export const bookingController = { createNewBooking };
