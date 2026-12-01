import { Router } from "express";
import { bookingController } from "./booking.controller";
import authMiddleware from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../type";

const router = Router();

router.post(
    "/",
    authMiddleware(USER_ROLE.attendee, USER_ROLE.organizer),
    bookingController.createNewBooking,
);

// Get all bookings for authenticated user
router.get(
    "/",
    authMiddleware(USER_ROLE.attendee, USER_ROLE.organizer),
    bookingController.getAllBooking,
);

export const bookingRouter = router;
