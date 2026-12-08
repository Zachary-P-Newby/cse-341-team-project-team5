import { Router } from 'express';
import { trainsApi} from './trains.js';

import {
  getUsers,
  updateUserById,
  deleteUserById,
} from "../controllers/user-admin.js";

import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import {
  getAllBookings,
  getPaginatedBookingsController,
  updateBooking,
  deleteBooking
} from "../controllers/bookings.js";

// used ai
import { getTripById, getAllPaginatedTrips } from '../controllers/trips.js';
import { getAllStations, getStationById } from '../controllers/stations.js';

const router = Router();


// Trains API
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 trains:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Failed to retrieve trains
 */
router.get('/trains', trainsApi);


import {
  getAllTicketClasses,
  getTicketClassesForDay,
} from "../controllers/ticket-classes.js";


/**
 * @openapi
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
 *     summary: Retrieve bookings available to the authenticated user
 *     description: Requires an authenticated session. Admins can view all bookings; other users can view bookings matching their email address.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of bookings per page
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
 *     responses:
 *       200:
 *         description: Paginated bookings retrieved successfully
 *       400:
 *         description: Invalid pagination, sort, order, search, or filter parameters
 *       500:
 *         description: Unable to retrieve bookings
 */


router.get("/bookings", getPaginatedBookingsController);
/** 
* description: Bookings retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin authorization required
 *       500:
 *         description: Unable to retrieve bookings
 */
router.get("/bookings", requireApiLogin, getAllBookings);

/**
 * @openapi
 * /api/bookings/{bookingId}:
 *   put:
 *     summary: Update a booking
 *     description: Requires an authenticated session. Admins can update any booking; other users can update only bookings with a passenger email matching their account.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking reference returned when the booking was created.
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
 *         description: Booking not found or not accessible to this user
 *       500:
 *         description: Unable to update booking
 */
router.put("/bookings/:bookingId",requireApiLogin, updateBooking);

/**
 * @openapi
 * /api/bookings/{bookingId}:
 *   delete:
 *     summary: Delete a booking
 *     description: Requires an authenticated session. Admins can delete any booking; other users can delete only bookings with a passenger email matching their account.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking reference returned when the booking was created.
 *     responses:
 *       204:
 *         description: Booking deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Booking ownership could not be verified
 *       404:
 *         description: Booking not found or not accessible to this user
 *       500:
 *         description: Unable to delete booking
 */
router.delete("/bookings/:bookingId",requireApiLogin, deleteBooking);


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
 *           description: Custom URL-friendly trip identifier
 *           example: gorge-explorer
 *         name:
 *           type: string
 *           description: Display name of the trip
 *           example: Kurobe Gorge Explorer
 *         description:
 *           type: string
 *           description: Detailed summary of the trip experience
 *           example: Navigate through dramatic gorges and cross spectacular bridges in the Northern Alps.
 *         region:
 *           type: string
 *           description: Geographic region of the trip
 *           example: central
 *         startStation:
 *           type: string
 *           description: Departure station identifier
 *           example: unazuki
 *         endStation:
 *           type: string
 *           description: Arrival station identifier
 *           example: keyakidaira
 *         duration:
 *           type: string
 *           description: Estimated travel duration
 *           example: 1.5 hours
 *         distance:
 *           type: number
 *           description: Total route distance in kilometers
 *           example: 20
 *         highlights:
 *           type: array
 *           items:
 *             type: string
 *           description: Notable scenic attractions along the route
 *           example: ["Kurobe Gorge", "Alpine bridges", "Waterfall views"]
 *         bestSeason:
 *           type: string
 *           description: Recommended season for traveling
 *           example: autumn
 *         operatingMonths:
 *           type: array
 *           items:
 *             type: integer
 *           description: Months of the year the route operates (1-12)
 *           example: [4, 5, 6, 7, 8, 9, 10, 11]
 *         imageUrl:
 *           type: string
 *           description: Path to the route image asset
 *           example: /images/routes/gorge-explorer.png
 */

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Retrieve all trips
 *     description: Returns a JSON array of all available trips. Returns an empty array if no trips exist.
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
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum:
 *             - name
 *             - region
 *           default: name
 *         description: Trip field to sort by
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum:
 *             - asc
 *             - desc
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *         description: Text to search for in trip fields
 *       - in: query
 *         name: region
 *         schema:
 *           type: string
 *         description: Filter trips by region
 *       - in: query
 *         name: bestSeason
 *         schema:
 *           type: string
 *         description: Filter trips by best season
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
 *                     sort:
 *                       type: string
 *                       enum: [name, region]
 *                     order:
 *                       type: string
 *                       enum: [asc, desc]
 *                     q:
 *                       type: string
 *                       nullable: true
 *                     region:
 *                       type: string
 *                       nullable: true
 *                     bestSeason:
 *                       type: string
 *                       nullable: true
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Internal server error
 */
router.get('/trips', getAllPaginatedTrips);

/**
 * @swagger
 * /api/trips/{id}:
 *   get:
 *     summary: Retrieve a single trip by ID
 *     description: Returns a single trip matching the custom slug ID.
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
 *         description: Matching trip object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Trip'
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
router.get('/trips/:id', getTripById);

// stations
/**
* @swagger
* /api/stations:
*   get:
*     summary: Gets all of the train stations
*     tags:
*       - Stations
*     responses:
*       200:
*         description: All stations
*       500:
*         description: Internal service error
*/
router.get('/stations', getAllStations);

/**
* @swagger
* /api/stations/{id}:
*   get:
*     summary: Gets a station by id
*     parameters:
*       - in: path
*         name: id
*         required: true
*         schema:
*           type: string
*         description: The station ID
*     tags:
*       - Stations
*     responses:
*       200:
*         description: Station found
*       404:
*         description: Station not found
*       500:
*         description: Internal service error
*/
router.get("/stations/:id", getStationById);


// USER ADMIN API

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get users visible to the logged-in user, admin users can see all users, while non-admin users can only see themselves.
 *     parameters:
 *      - in: query
 *        name: query
 *        schema:
 *          type: string
 *          description: Optional search query to filter users by name or email
 *      - in: query
 *        name: role
 *        schema:
 *          type: string
 *          description: Optional role name to filter users by role
 *      - in: query
 *        name: page
 *        schema:
 *          type: integer
 *          description: Optional page number for pagination (default is 1)
 *     tags:
 *       - Users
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
