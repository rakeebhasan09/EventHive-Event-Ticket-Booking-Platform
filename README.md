# EventHive - Event Ticket Booking Platform

A REST API for creating events and booking tickets. **Organizers** publish and manage events, and **attendees** browse events and book seats.

## Links

| Resource          | URL                                                                      |
| ----------------- | ------------------------------------------------------------------------ |
| Live Deployment   | `https://your-live-url.example.com`                                      |
| Interview Video   | `https://drive.google.com/your-interview-video-link`                     |
| GitHub Repository | https://github.com/rakeebhasan09/EventHive-Event-Ticket-Booking-Platform |

## Features

- User signup and login with JWT authentication
- Password hashing with bcrypt
- Role-based access control (`organizer` and `attendee`)
- Event creation, listing, details, update and deletion
- Ticket booking inside a database transaction with row locking, which prevents overselling
- Booking history for the logged-in user

## Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express 5
- **Database:** PostgreSQL (`pg`, raw SQL)
- **Authentication:** JSON Web Token, bcryptjs
- **Dev Tooling:** tsx

## Project Structure

```text
src/
├── app.ts              # Express app and route registration
├── server.ts           # Server entry point
├── config/             # Environment and database setup
├── middleware/         # Authentication and role guard
├── modules/
│   ├── auth/           # route, controller, service, repository, interface
│   ├── event/
│   └── booking/
├── type/               # Shared types
└── utils/              # AppError, password and token helpers
```

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- A PostgreSQL database (local or hosted)

### Installation

```bash
git clone https://github.com/rakeebhasan09/EventHive-Event-Ticket-Booking-Platform.git
cd EventHive-Event-Ticket-Booking-Platform
npm install
cp .env.example .env
```

Fill in your values in `.env`, then start the development server:

```bash
npm run dev
```

The server runs at `http://localhost:5000` (or the `PORT` you set). The required tables are created automatically on startup.

## Environment Variables

| Variable         | Description                                                         | Example                                              |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| `PORT`           | Port the server listens on                                          | `5000`                                               |
| `DATABASE_URL`   | PostgreSQL connection string                                        | `postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME` |
| `JWT_SECRET`     | Secret used to sign tokens                                          | `replace_with_a_long_random_secret`                  |
| `JWT_EXPIRES_IN` | Intended token lifetime. Tokens currently expire after a fixed `7d` | `7d`                                                 |

## Database Schema

### `users`

| Column                     | Type         | Notes                               |
| -------------------------- | ------------ | ----------------------------------- |
| `id`                       | SERIAL       | Primary key                         |
| `name`                     | VARCHAR(255) |                                     |
| `email`                    | VARCHAR(255) | Unique, required                    |
| `password`                 | VARCHAR(255) | Hashed, required                    |
| `role`                     | VARCHAR(100) | `attendee` (default) or `organizer` |
| `created_at`, `updated_at` | TIMESTAMP    | Default `NOW()`                     |

### `events`

| Column                     | Type         | Notes                          |
| -------------------------- | ------------ | ------------------------------ |
| `id`                       | SERIAL       | Primary key                    |
| `title`                    | VARCHAR(255) | Required                       |
| `description`              | TEXT         | Required                       |
| `category`                 | VARCHAR(150) | Required                       |
| `date`                     | VARCHAR(150) | Required, ISO 8601 recommended |
| `location`                 | VARCHAR(150) | Required                       |
| `total_seats`              | INT          | Required                       |
| `available_seats`          | INT          | Required                       |
| `price`                    | INT          | Required                       |
| `organizer_id`             | INT          | ID of the creating user        |
| `created_at`, `updated_at` | TIMESTAMP    | Default `NOW()`                |

### `bookings`

| Column                     | Type        | Notes               |
| -------------------------- | ----------- | ------------------- |
| `id`                       | SERIAL      | Primary key         |
| `event_id`                 | INT         | Required            |
| `attendee_id`              | INT         | Required            |
| `tickets_booked`           | INT         | Required            |
| `total_price`              | INT         | Required            |
| `status`                   | VARCHAR(20) | Default `confirmed` |
| `created_at`, `updated_at` | TIMESTAMP   | Default `NOW()`     |

## API Documentation

**Base URL (local):** `http://localhost:5000`  
**Base URL (live):** `https://your-live-url.example.com`

### Authentication

Protected endpoints require a token from the login endpoint:

```http
Authorization: Bearer <token>
```

### Endpoint Summary

| Method | Endpoint              | Description                       | Access            |
| ------ | --------------------- | --------------------------------- | ----------------- |
| GET    | `/`                   | Health check                      | Public            |
| POST   | `/api/v1/auth/signup` | Register a user                   | Public            |
| POST   | `/api/v1/auth/login`  | Log in and receive a token        | Public            |
| POST   | `/api/v1/events`      | Create an event                   | Organizer         |
| GET    | `/api/v1/events`      | List all events                   | Public            |
| GET    | `/api/v1/events/:id`  | Get one event with organizer info | Public            |
| PATCH  | `/api/v1/events/:id`  | Update an event                   | Organizer (owner) |
| DELETE | `/api/v1/events/:id`  | Delete an event                   | Organizer (owner) |
| POST   | `/api/v1/bookings`    | Book tickets                      | Authenticated     |
| GET    | `/api/v1/bookings`    | List your bookings                | Authenticated     |

### Response Format

```json
{
    "success": true,
    "message": "Operation description",
    "data": {}
}
```

Error responses contain `success: false` and `message`. See [Known Limitations](#known-limitations) for the cases that do not follow this format.

### Common Authentication Errors

| Status | Message                                                                              |
| ------ | ------------------------------------------------------------------------------------ |
| 401    | `Authorization token is required!`                                                   |
| 401    | `Missing/Invalid token!` (empty, invalid or expired token, or user no longer exists) |
| 403    | `caller is not an organizer` (organizer-only endpoints)                              |

---

### Health Check

`GET /`

**Response `200`**

```json
{
    "success": true,
    "message": "Yah! EventHive Event Ticket Booking Platform Server is running and this is root route...",
    "author": "MD Rakeeb Hasan"
}
```

---

### Register User

`POST /api/v1/auth/signup`

| Field      | Type   | Required | Notes                               |
| ---------- | ------ | -------- | ----------------------------------- |
| `name`     | string | No       |                                     |
| `email`    | string | Yes      | Must be unique                      |
| `password` | string | Yes      |                                     |
| `role`     | string | No       | `attendee` (default) or `organizer` |

**Request**

```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "123456",
    "role": "organizer"
}
```

**Response `201`**

```json
{
    "success": true,
    "message": "User registered successfully",
    "data": {
        "id": 1,
        "name": "John Doe",
        "email": "john@example.com",
        "role": "organizer",
        "created_at": "2026-12-02T10:00:00.000Z",
        "updated_at": "2026-12-02T10:00:00.000Z"
    }
}
```

| Error | Message                    |
| ----- | -------------------------- |
| 409   | `email already registered` |

---

### Login User

`POST /api/v1/auth/login`

**Request**

```json
{
    "email": "john@example.com",
    "password": "123456"
}
```

**Response `200`**

```json
{
    "success": true,
    "message": "Login successful",
    "data": {
        "token": "<jwt_token>",
        "user": {
            "id": 1,
            "name": "John Doe",
            "email": "john@example.com",
            "role": "organizer"
        }
    }
}
```

| Error | Message                                       |
| ----- | --------------------------------------------- |
| 404   | `invalid email or password` (email not found) |
| 401   | `invalid email or password` (wrong password)  |

---

### Create Event

`POST /api/v1/events` (Organizer only)

All fields below are required. `available_seats` and `organizer_id` are set by the server.

**Request**

```json
{
    "title": "Tech Conference",
    "description": "Annual developer conference",
    "category": "Technology",
    "date": "2027-05-20T10:00:00Z",
    "location": "Dhaka",
    "total_seats": 100,
    "price": 500
}
```

**Response `201`**

```json
{
    "success": true,
    "message": "Event created successfully",
    "data": {
        "id": 1,
        "title": "Tech Conference",
        "description": "Annual developer conference",
        "category": "Technology",
        "date": "2027-05-20T10:00:00Z",
        "location": "Dhaka",
        "total_seats": 100,
        "available_seats": 100,
        "price": 500,
        "organizer_id": 1,
        "created_at": "2026-12-02T10:00:00.000Z",
        "updated_at": "2026-12-02T10:00:00.000Z"
    }
}
```

| Error     | Message                                                    |
| --------- | ---------------------------------------------------------- |
| 401 / 403 | See [authentication errors](#common-authentication-errors) |
| 500       | Database error message (for example, a missing field)      |

---

### Get All Events

`GET /api/v1/events`

Returns events ordered by newest first.

**Response `200`**

```json
{
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
        {
            "id": 1,
            "title": "Tech Conference",
            "description": "Annual developer conference",
            "category": "Technology",
            "date": "2027-05-20T10:00:00Z",
            "location": "Dhaka",
            "total_seats": 100,
            "available_seats": 100,
            "price": 500,
            "organizer_id": 1,
            "created_at": "2026-12-02T10:00:00.000Z",
            "updated_at": "2026-12-02T10:00:00.000Z"
        }
    ]
}
```

---

### Get Single Event

`GET /api/v1/events/:id`

**Response `200`**

```json
{
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
        "id": 1,
        "title": "Tech Conference",
        "description": "Annual developer conference",
        "category": "Technology",
        "date": "2027-05-20T10:00:00Z",
        "location": "Dhaka",
        "total_seats": 100,
        "available_seats": 100,
        "price": 500,
        "organizer_id": 1,
        "created_at": "2026-12-02T10:00:00.000Z",
        "updated_at": "2026-12-02T10:00:00.000Z",
        "organizer": {
            "id": 1,
            "name": "John Doe",
            "email": "john@example.com"
        }
    }
}
```

| Error | Message           |
| ----- | ----------------- |
| 400   | `invalid id`      |
| 404   | `event not found` |

---

### Update Event

`PATCH /api/v1/events/:id` (Organizer who owns the event)

Updatable fields (at least one is required): `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. Other fields are ignored. `total_seats` must be a positive integer and `price` a non-negative integer.

When `total_seats` changes, `available_seats` becomes `total_seats - confirmed tickets sold`. A price change affects only future bookings.

**Request**

```json
{
    "title": "TypeScript Masterclass",
    "total_seats": 60
}
```

**Response `200`** (no tickets sold)

```json
{
    "success": true,
    "message": "Event updated successfully",
    "data": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "description": "Annual developer conference",
        "category": "Technology",
        "date": "2027-05-20T10:00:00Z",
        "location": "Dhaka",
        "total_seats": 60,
        "available_seats": 60,
        "price": 500,
        "organizer_id": 1,
        "created_at": "2026-12-02T10:00:00.000Z",
        "updated_at": "2026-12-02T11:00:00.000Z"
    }
}
```

| Error | Message                                                          |
| ----- | ---------------------------------------------------------------- |
| 400   | `Invalid event ID`                                               |
| 400   | `At least one updatable field is required`                       |
| 400   | `Invalid <field>`                                                |
| 400   | `total_seats cannot be lower than tickets already sold (<sold>)` |
| 403   | `You are not the owner of this event`                            |
| 404   | `Event not found`                                                |

---

### Delete Event

`DELETE /api/v1/events/:id` (Organizer who owns the event)

An event with confirmed bookings cannot be deleted. Its cancelled bookings are removed together with it.

**Response `200`**

```json
{
    "success": true,
    "message": "Event deleted successfully",
    "data": null
}
```

| Error | Message                                                |
| ----- | ------------------------------------------------------ |
| 400   | `Invalid event ID`                                     |
| 400   | `Cannot delete event because confirmed bookings exist` |
| 403   | `You are not the owner of this event`                  |
| 404   | `Event not found`                                      |

---

### Book Tickets

`POST /api/v1/bookings` (Authenticated)

| Field            | Type    | Required | Notes          |
| ---------------- | ------- | -------- | -------------- |
| `event_id`       | number  | Yes      |                |
| `tickets_booked` | integer | Yes      | Greater than 0 |

**Request**

```json
{
    "event_id": 1,
    "tickets_booked": 2
}
```

**Response `201`**

```json
{
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
        "id": 1,
        "event_id": 1,
        "attendee_id": 2,
        "tickets_booked": 2,
        "total_price": 1000,
        "status": "confirmed",
        "created_at": "2026-12-02T10:00:00.000Z",
        "updated_at": "2026-12-02T10:00:00.000Z"
    }
}
```

| Error | Message                                        |
| ----- | ---------------------------------------------- |
| 400   | `Invalid ticket quantity`                      |
| 400   | `Cannot book an event that has already passed` |
| 400   | `Sold Out / Insufficient seats`                |
| 403   | `Organizers cannot book their own events`      |
| 404   | `Event not found`                              |

---

### Get My Bookings

`GET /api/v1/bookings` (Authenticated)

**Response `200`**

```json
{
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
        {
            "id": 1,
            "tickets_booked": 2,
            "total_price": 1000,
            "status": "confirmed",
            "created_at": "2026-12-02T10:00:00.000Z",
            "event": {
                "id": 1,
                "title": "Tech Conference",
                "date": "2027-05-20T10:00:00Z",
                "location": "Dhaka"
            }
        }
    ]
}
```

| Error | Message                                        |
| ----- | ---------------------------------------------- |
| 404   | `booking not found` (the user has no bookings) |

---

## Author

**MD Rakeeb Hasan**
