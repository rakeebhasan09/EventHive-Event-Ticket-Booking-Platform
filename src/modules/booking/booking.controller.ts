import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import type { JwtPayload } from "jsonwebtoken";

const createNewBooking = async (req: Request, res: Response) => {
    try {
        const payload = req.body;
        const user = req.user;

        const result = await bookingService.createBookingIntoDB(
            payload,
            user as JwtPayload,
        );

        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: null,
        });
    } catch (error: any) {
        res.status(error.statusCode).json({
            success: false,
            message: error?.message || "internal server error!",
        });
    }
};

export const bookingController = { createNewBooking };
