import type { JwtPayload } from "jsonwebtoken";
import type { IBooking } from "./booking.interface";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

const createBookingQuery = async (payload: IBooking, user: JwtPayload) => {
    const { event_id, tickets_booked } = payload;

    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new AppError("Invalid ticket quantity", 400);
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            `
                SELECT *
                FROM events
                WHERE id = $1
                FOR UPDATE
            `,
            [event_id],
        );

        if (eventResult.rowCount === 0) {
            throw new AppError("Event not found", 404);
        }

        const event = eventResult.rows[0];

        if (Number(user.id) === Number(event.organizer_id)) {
            throw new AppError("Organizers cannot book their own events", 403);
        }

        const eventDate = new Date(event.date);

        if (eventDate.getTime() <= Date.now()) {
            throw new AppError(
                "Cannot book an event that has already passed",
                400,
            );
        }

        if (Number(event.available_seats) < tickets_booked) {
            throw new AppError("Sold Out / Insufficient seats", 400);
        }

        const total_price = Number(event.price) * tickets_booked;

        const updateSeat = await client.query(
            `
                UPDATE events
                SET available_seats = available_seats - $1
                WHERE id = $2
                RETURNING available_seats
            `,
            [tickets_booked, event_id],
        );

        const bookingResult = await client.query(
            `
                INSERT INTO bookings (
                    event_id,
                    attendee_id,
                    tickets_booked,
                    total_price
                )
                VALUES ($1, $2, $3, $4)
                RETURNING *
            `,
            [event_id, user.id, tickets_booked, total_price],
        );

        await client.query("COMMIT");

        return bookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getAllBookingQuery = async (user: JwtPayload) => {
    const bookingData = await pool.query(
        `
        SELECT
            b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            json_build_object(
            'id', e.id,
            'title', e.title,
            'date', e.date,
            'location', e.location
            ) AS event
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1 ORDER BY b.created_at DESC
    `,
        [user.id],
    );

    if (bookingData.rowCount === 0) {
        throw new AppError("booking not found", 404);
    }

    return bookingData;
};

const cancelBookingQuery = async (id: string, user: JwtPayload) => {
    const booking_id = Number(id);
    if (!Number.isInteger(booking_id) || booking_id <= 0) {
        throw new AppError("invalid id", 400);
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const bookingResult = await client.query(
            `
                SELECT b.*, e.date AS event_date
                FROM bookings b
                JOIN events e ON e.id = b.event_id
                WHERE b.id = $1
                FOR UPDATE
            `,
            [booking_id],
        );

        if (bookingResult.rowCount === 0) {
            throw new AppError("Not Found", 404);
        }

        const booking = bookingResult.rows[0];

        if (booking.attendee_id !== user.id) {
            throw new AppError("booking belongs to another user", 403);
        }

        if (booking.status === "cancelled") {
            throw new AppError("already cancelled", 409);
        }

        if (new Date(booking.event_date).getTime() <= Date.now()) {
            throw new AppError(
                "a booking cannot be cancelled after the event has started",
                400,
            );
        }

        const updatedBooking = await client.query(
            `
                UPDATE bookings
                SET status = 'cancelled',
                    updated_at = NOW()
                WHERE id = $1
                RETURNING *
            `,
            [booking_id],
        );

        const updatedEvent = await client.query(
            `
                UPDATE events
                SET available_seats = available_seats + $1,
                    updated_at = NOW()
                WHERE id = $2
                RETURNING *
            `,
            [booking.tickets_booked, booking.event_id],
        );

        await client.query("COMMIT");

        return {
            booking: updatedBooking.rows[0],
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingRepository = {
    createBookingQuery,
    getAllBookingQuery,
    cancelBookingQuery,
};
