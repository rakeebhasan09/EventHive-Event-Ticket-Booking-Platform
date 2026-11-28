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

export const eventRepository = {
    eventCreateQuery,
    getEventsQuery,
    getEventByIDQuery,
};
