import AppError from "../../utils/AppError";
import type { IEvent } from "./event.interface";
import { eventRepository } from "./event.repository";

const createEventIntoDB = async (payload: IEvent, organizer_id: number) => {
    payload.available_seats = payload.total_seats;
    payload.organizer_id = organizer_id;

    const result = await eventRepository.eventCreateQuery(payload);
    return result;
};

const getAllEvents = async () => {
    const result = await eventRepository.getEventsQuery();
    return result;
};

const getEventByID = async (id: string) => {
    const result = await eventRepository.getEventByIDQuery(id as string);
    return result;
};

// const updateEvent = async (id: string, userId: number, payload: IEvent) => {
//     const result = await eventRepository.updateEventByIDQuery(
//         id,
//         userId,
//         payload,
//     );
//     return result;
// };

const deleteEvent = async (id: string, userId: number) => {
    const result = await eventRepository.deleteEventByIDQuery(id, userId);

    return result;
};

export const eventService = {
    createEventIntoDB,
    getAllEvents,
    getEventByID,
    // updateEvent,
    deleteEvent,
};
