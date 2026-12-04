import type { Request, Response } from "express";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        const organizer_id = user?.id;
        const result = await eventService.createEventIntoDB(
            req.body,
            organizer_id,
        );

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result.rows[0],
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message || "internal server error!",
        });
    }
};

// Get All Events
const getAllEvents = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getAllEvents();
        res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: result.rows,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message || "internal server error!",
        });
    }
};

// Get Single Event By ID
const getSingleEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await eventService.getEventByID(id as string);
        res.status(200).json({
            success: true,
            message: "Event retrieved successfully",
            data: result,
        });
    } catch (error: any) {
        res.status(error.statusCode).json({
            success: false,
            message: error?.message || "internal server error!",
        });
    }
};

// Update Event
// const updateEvent = async (req: Request, res: Response) => {
//     try {
//         const { id } = req.params;
//         const userId = req.user?.id;

//         const result = await eventService.updateEvent(
//             id as string,
//             userId as number,
//             req.body,
//         );

//         res.status(200).json({
//             success: true,
//             message: "Event updated successfully",
//             data: result,
//         });
//     } catch (error: any) {
//         res.status(500).json({
//             success: false,
//             message: error?.message || "internal server error!",
//         });
//     }
// };

// Delete Event
const deleteEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;

        const result = await eventService.deleteEvent(
            id as string,
            userId as number,
        );

        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: result,
        });
    } catch (error: any) {
        res.status(error.statusCode).json({
            success: false,
            message: error?.message,
        });
    }
};

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    // updateEvent,
    deleteEvent,
};
