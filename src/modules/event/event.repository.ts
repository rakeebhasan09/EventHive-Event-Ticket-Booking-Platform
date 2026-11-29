import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IEvent } from "./event.interface";

const eventCreateQuery = async (payload: IEvent) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id,
    } = payload;

    const result = await pool.query(
        `
            INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            available_seats,
            price,
            organizer_id,
        ],
    );

    return result;
};

const getEventsQuery = async () => {
    const result = await pool.query(`
            SELECT * FROM events ORDER BY created_at DESC
        `);

    return result;
};

const getEventByIDQuery = async (id: string) => {
    const eventId = Number(id);
    if (!Number.isInteger(eventId) || Number(eventId) <= 0) {
        throw new AppError("invalid id", 400);
    }

    const result = await pool.query(
        `
            SELECT * FROM events WHERE id = $1
        `,
        [eventId],
    );

    if (result.rowCount === 0) {
        throw new AppError("event not found", 404);
    }

    const event = result.rows[0];
    const organizer_id = event.organizer_id;

    const organizerResult = await pool.query(
        `
            SELECT id, name, email FROM users WHERE id = $1
        `,
        [organizer_id],
    );

    event.organizer = organizerResult.rows[0];

    return event;
};

const deleteEventByIDQuery = async (id: string, userId: number) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new AppError("Invalid event ID", 400);
    }

    const eventResult = await pool.query(
        `SELECT id, organizer_id FROM events WHERE id = $1`,
        [eventId],
    );

    if (eventResult.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    if (eventResult.rows[0].organizer_id !== userId) {
        throw new AppError("You are not the owner of this event", 403);
    }

    const bookingResult = await pool.query(
        `
            SELECT id
            FROM bookings
            WHERE event_id = $1
            AND status = 'confirmed'
            LIMIT 1
        `,
        [eventId],
    );

    if (bookingResult.rows.length > 0) {
        throw new AppError(
            "Cannot delete event because confirmed bookings exist",
            400,
        );
    }

    // 5. Delete Event
    await pool.query(`DELETE FROM events WHERE id = $1`, [eventId]);

    return null;
};

export const eventRepository = {
    eventCreateQuery,
    getEventsQuery,
    getEventByIDQuery,
    deleteEventByIDQuery,
};
