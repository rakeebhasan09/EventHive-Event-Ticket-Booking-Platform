import type { JwtPayload } from "jsonwebtoken";
import type { IUser } from "../auth/auth.interface";
import type { IBooking } from "./booking.interface";
import { bookingRepository } from "./booking.repository";

const createBookingIntoDB = async (payload: IBooking, user: JwtPayload) => {
    const result = await bookingRepository.createBookingQuery(payload, user);
    return result;
};

const getAllBooking = async (user: JwtPayload) => {
    const result = await bookingRepository.getAllBookingQuery(
        user as JwtPayload,
    );
    return result;
};

const cancelBooking = async (id: string, user: JwtPayload) => {
    const result = await bookingRepository.cancelBookingQuery(
        id as string,
        user as JwtPayload,
    );

    return result.booking;
};

export const bookingService = {
    createBookingIntoDB,
    getAllBooking,
    cancelBooking,
};
