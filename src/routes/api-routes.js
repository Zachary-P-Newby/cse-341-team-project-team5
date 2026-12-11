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
  getBookingByIdController,
  createBookingController,
  updateBooking,
  deleteBooking,
} from "../controllers/bookings.js";

// used ai
import { getTripById, getAllPaginatedTrips } from '../controllers/trips.js';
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
router.get("/trains", trainsApi);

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
 * /api/bookings:
 *   post:
 *     summary: Create a booking
 *     tags:
 *       - Bookings
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - scheduleId
 *               - tripId
 *               - ticketClass
 *               - passengers
 *             properties:
 *               scheduleId:
 *                 type: integer
 *               tripId:
 *                 type: string
 *               ticketClass:
 *                 type: string
 *                 enum: [standard, premium, first]
 *               selectedDay:
 *                 type: string
 *               passengers:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Booking created
 *       400:
 *         description: Invalid booking information
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Booking ownership could not be verified
 */
router.post(
  "/bookings",
  requireApiLogin,
  createBookingController
);

/**
 * @swagger
 * /api/bookings/{bookingId}:
 *   get:
 *     summary: Retrieve one booking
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
 *       200:
 *         description: Booking retrieved
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Booking not found or inaccessible
 */
router.get(
  "/bookings/:bookingId",
  requireApiLogin,
  getBookingByIdController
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
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 10
 *         description: Number of trips to return per page
 *     responses:
 *       200:
 *         description: A paginated list of trips
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Trip'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalTrips:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPrevPage:
 *                       type: boolean
 *       400:
 *         description: Invalid pagination parameters
 *       500:
 *         description: Internal server error
 */
router.get('/trips', getAllPaginatedTrips);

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
router.get("/users", requireApiLogin, getUsers);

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

export default router;
