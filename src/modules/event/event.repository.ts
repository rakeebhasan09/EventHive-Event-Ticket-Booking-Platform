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

// Update Event By ID
// const updateEventByIDQuery = async (
//     id: string,
//     userId: number,
//     payload: Partial<IEvent>,
// ) => {
//     const eventId = Number(id);

//     if (!Number.isInteger(eventId) || eventId <= 0) {
//         throw new AppError("Invalid event ID", 400);
//     }

//     const eventResult = await pool.query(
//         `SELECT id, organizer_id, total_seats, available_seats
//          FROM events
//          WHERE id = $1`,
//         [eventId],
//     );

//     if (eventResult.rows.length === 0) {
//         throw new AppError("Event not found", 404);
//     }

//     const existingEvent = eventResult.rows[0];

//     if (existingEvent.organizer_id !== userId) {
//         throw new AppError("You are not the owner of this event", 403);
//     }

//     const fields = Object.keys(payload) as (keyof IEvent)[];

//     if (fields.length === 0) {
//         throw new AppError("No fields provided for update", 400);
//     }

//     const setValues: string[] = [];
//     const values: unknown[] = [];

//     fields.forEach((field) => {
//         values.push(payload[field]);
//         setValues.push(`${field} = $${values.length}`);
//     });

//     if (payload.total_seats !== undefined) {
//         const soldResult = await pool.query(
//             `
//                 SELECT COALESCE(SUM(tickets_booked), 0) AS sold
//                 FROM bookings
//                 WHERE event_id = $1
//                 AND status = 'confirmed'
//             `,
//             [eventId],
//         );

//         const sold = Number(soldResult.rows[0].sold);

//         const newTotalSeats = Number(payload.total_seats);

//         const newAvailableSeats = newTotalSeats - sold;

//         if (newAvailableSeats < 0) {
//             throw new AppError(
//                 `Cannot reduce total seats below sold tickets (${sold})`,
//                 400,
//             );
//         }

//         values.push(newAvailableSeats);

//         setValues.push(`available_seats = $${values.length}`);
//     }

//     values.push(eventId);

//     const result = await pool.query(
//         `
//             UPDATE events
//             SET ${setValues.join(", ")}
//             WHERE id = $${values.length}
//             RETURNING *
//         `,
//         values,
//     );

//     return result.rows[0];
// };

const deleteEventByIDQuery = async (id: string, userId: number) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new AppError("Invalid event ID", 400);
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE`,
            [eventId],
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        if (eventResult.rows[0].organizer_id !== userId) {
            throw new AppError("You are not the owner of this event", 403);
        }

        const bookingResult = await client.query(
            `SELECT status FROM bookings WHERE event_id = $1 FOR UPDATE`,
            [eventId],
        );

        if (bookingResult.rows.some((b) => b.status === "confirmed")) {
            throw new AppError(
                "Cannot delete event because confirmed bookings exist",
                400,
            );
        }

        await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);
        await client.query("COMMIT");

        return null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const eventRepository = {
    eventCreateQuery,
    getEventsQuery,
    getEventByIDQuery,
    // updateEventByIDQuery,
    deleteEventByIDQuery,
};
