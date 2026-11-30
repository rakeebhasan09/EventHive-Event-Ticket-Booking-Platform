import type { JwtPayload } from "jsonwebtoken";
import type { IBooking } from "./booking.interface";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

const createBookingQuery = async (payload: IBooking, user: JwtPayload) => {
    const { event_id, tickets_booked } = payload;

    const event = await pool.query(
        `
            SELECT * FROM events WHERE id = $1
        `,
        [event_id],
    );

    if (event.rowCount == 0) {
        throw new AppError("Not Found", 404);
    }

    const organizer_id = event.rows[0].organizer_id;
    if (user.id === organizer_id) {
        throw new AppError("organizers cannot book their own events", 403);
    }

    // Check whether event date has passed
    const eventDate = new Date(event.rows[0].date);
    const currentDate = new Date();

    if (eventDate.getTime() <= currentDate.getTime()) {
        throw new AppError(
            "Cannot booked an event that has already passed",
            400,
        );
    }

    // Check the available seats
    if (event.rows[0].available_seats < tickets_booked) {
        throw new AppError("Sold Out / Insufficient seats", 400);
    }

    // console.log(event.rows[0]);
};

export const bookingRepository = { createBookingQuery };
