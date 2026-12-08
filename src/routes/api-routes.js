import { Router } from "express";
import { trainsApi } from "./trains.js";

import {
  getUsers,
  updateUserById,
  deleteUserById,
} from "../controllers/user-admin.js";

import { requireApiLogin } from "../middleware/auth.js";

import {
  getPaginatedBookingsController,
  updateBooking,
  deleteBooking,
} from "../controllers/bookings.js";

// used ai
import {
  createTrip,
  deleteTrip as deleteTripById,
  getAllTrips,
  getTripById,
  updateTrip as updateTripById,
} from '../controllers/trips.js';
import { getAllStations, getStationById } from '../controllers/stations.js';

import {
  getAllTicketClasses,
  getTicketClassesForDay,
} from "../controllers/ticket-classes.js";

const router = Router();

/**
 * @swagger
 * /api/trains:
 *   get:
 *     summary: Retrieve all trains
 *     tags:
 *       - Trains
 *     responses:
 *       200:
 *         description: Trains retrieved successfully
 *       500:
 *         description: Failed to retrieve trains
 */
router.get('/trains', trainsApi);


import {
  getAllTicketClasses,
  getTicketClassesForDay,
} from "../controllers/ticket-classes.js";
import { processApiLogin } from '../controllers/users.js';


/**
 * @swagger
 * /api/ticket-classes:
 *   get:
 *     summary: Get ticket classes
 *     tags:
 *       - Ticket Classes
 *     parameters:
 *       - in: query
 *         name: day
 *         required: false
 *         schema:
 *           type: string
 *           enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *         description: Optional weekday used to filter available ticket classes
 *     responses:
 *       200:
 *         description: List of ticket classes
 *       400:
 *         description: Invalid weekday
 *       500:
 *         description: Failed to fetch ticket classes
 */
router.get("/ticket-classes", (req, res, next) => {
  if (req.query.day) {
    return getTicketClassesForDay(req, res, next);
  }

  return getAllTicketClasses(req, res, next);
});

/**
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: Retrieve paginated and filtered bookings
 *     description: Requires authentication. Admins can view all bookings. Other users can view only bookings matching their email address.
 *     tags:
 *       - Bookings
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [createdAt, id]
 *           default: createdAt
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *       - in: query
 *         name: ticketClass
 *         schema:
 *           type: string
 *         description: Filter bookings by ticket class
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Include bookings from this date, inclusive
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Include bookings through this date, inclusive
 *     responses:
 *       200:
 *         description: Filtered bookings retrieved successfully
 *       400:
 *         description: Invalid pagination, sorting, or date parameters
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Booking ownership could not be verified
 *       500:
 *         description: Unable to retrieve bookings
 */
router.get(
  "/bookings",
  requireApiLogin,
  getPaginatedBookingsController
);

/**
 * @swagger
 * /api/bookings/{bookingId}:
 *   put:
 *     summary: Update a booking
 *     description: Admins can update any booking. Other users can update only bookings containing their email address.
 *     tags:
 *       - Bookings
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               passengers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - firstName
 *                     - lastName
 *                     - email
 *                     - phone
 *                   properties:
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     email:
 *                       type: string
 *                       format: email
 *                     phone:
 *                       type: string
 *     responses:
 *       200:
 *         description: Booking updated successfully
 *       400:
 *         description: Booking update data is required
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Booking ownership could not be verified
 *       404:
 *         description: Booking not found or not accessible
 *       500:
 *         description: Unable to update booking
 */
router.put(
  "/bookings/:bookingId",
  requireApiLogin,
  updateBooking
);

/**
 * @swagger
 * /api/bookings/{bookingId}:
 *   delete:
 *     summary: Delete a booking
 *     description: Admins can delete any booking. Other users can delete only bookings containing their email address.
 *     tags:
 *       - Bookings
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Booking deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Booking ownership could not be verified
 *       404:
 *         description: Booking not found or not accessible
 *       500:
 *         description: Unable to delete booking
 */
router.delete(
  "/bookings/:bookingId",
  requireApiLogin,
  deleteBooking
);

/**
 * @swagger
 * components:
 *   schemas:
 *     Trip:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - description
 *         - region
 *         - startStation
 *         - endStation
 *         - duration
 *         - distance
 *       properties:
 *         id:
 *           type: string
 *           example: gorge-explorer
 *         name:
 *           type: string
 *           example: Kurobe Gorge Explorer
 *         description:
 *           type: string
 *         region:
 *           type: string
 *           example: central
 *         startStation:
 *           type: string
 *           example: unazuki
 *         endStation:
 *           type: string
 *           example: keyakidaira
 *         duration:
 *           type: string
 *           example: 1.5 hours
 *         distance:
 *           type: number
 *           example: 20
 *         highlights:
 *           type: array
 *           items:
 *             type: string
 *         bestSeason:
 *           type: string
 *         operatingMonths:
 *           type: array
 *           items:
 *             type: integer
 *         imageUrl:
 *           type: string
 */

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Retrieve all trips
 *     tags:
 *       - Trips
 *     responses:
 *       200:
 *         description: Trips retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Trip"
 *       500:
 *         description: Internal server error
 */
router.get("/trips", getAllTrips);

/**
 * @swagger
 * /api/trips:
 *   post:
 *     summary: Create a trip
 *     description: Creates a trip from the supplied trip data
 *     tags:
 *       - Trips
 *     responses:
 *       201:
 *         description: Trip created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 id:
 *                   type: string
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
router.post('/trips', requireApiLogin, requireApiRole("admin"), createTrip);

/**
 * @swagger
 * /api/trips/{id}:
 *   get:
 *     summary: Retrieve a single trip by ID
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Matching trip object
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Internal server error
 */
router.get("/trips/:id", getTripById);


/**
 * @swagger
 * /api/trips/{id}:
 *   put:
 *     summary: Update a trip
 *     description: Updates the supplied fields for the trip matching this ID.
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Custom trip identifier (e.g., gorge-explorer)
 *     responses:
 *       200:
 *         description: Trip updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 trip:
 *                   $ref: '#/components/schemas/Trip'
 *       404:
 *         description: Trip not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Trip not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
router.put('/trips/:id', requireApiLogin, requireApiRole("admin"), updateTripById);


/**
 * @swagger
 * /api/trips/{id}:
 *   delete:
 *     summary: Delete a trip
 *     description: Deletes the trip matching this ID.
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Custom trip identifier (e.g., gorge-explorer)
 *     responses:
 *       204:
 *         description: Trip deleted successfully
 *       404:
 *         description: Trip not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Trip not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
router.delete('/trips/:id', requireApiLogin, requireApiRole("admin"), deleteTripById);



// stations
/**
 * @swagger
 * /api/stations:
 *   get:
 *     summary: Get all train stations
 *     tags:
 *       - Stations
 *     responses:
 *       200:
 *         description: All stations
 *       500:
 *         description: Internal service error
 */
router.get("/stations", getAllStations);

/**
 * @swagger
 * /api/stations/{id}:
 *   get:
 *     summary: Get a station by ID
 *     tags:
 *       - Stations
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Station found
 *       404:
 *         description: Station not found
 *       500:
 *         description: Internal service error
 */
router.get("/stations/:id", getStationById);

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get users visible to the logged-in user
 *     tags:
 *       - Users
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: Optional search query
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *         description: Optional role filter
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 */
router.get("/users", requireApiLogin, requireApiRole("admin"), getUsers);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Update a user
 *     tags:
 *       - Users
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 *       409:
 *         description: Email already in use
 */
router.put("/users/:id", requireApiLogin, updateUserById);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Delete a user
 *     tags:
 *       - Users
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User deleted
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.delete("/users/:id", requireApiLogin, deleteUserById);

/**
 * @swagger
 * /api/login:
 *   post:
 *     summary: Log in
 *     tags:
 *       - Users
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Successful login
 *       401:
 *         description: Missing fields or invalid password
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.post("/login", processApiLogin);

export default router;
