import { Router } from "express";
import { eventController } from "./event.controller";
import authMiddleware from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../type";

const router = Router();

// Create a new event
router.post(
    "/",
    authMiddleware(USER_ROLE.organizer),
    eventController.createEvent,
);

// Get All Events
router.get("/", eventController.getAllEvents);

// Get Single Event By ID
router.get("/:id", eventController.getSingleEvent);

// Update Event
// router.patch(
//     "/:id",
//     authMiddleware(USER_ROLE.organizer),
//     eventController.updateEvent,
// );

// Delete Event
router.delete(
    "/:id",
    authMiddleware(USER_ROLE.organizer),
    eventController.deleteEvent,
);

export const eventRouter = router;
