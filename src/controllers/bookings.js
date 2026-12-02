import {
    getAllBookings as findAllBookings,
    getBookingsByEmail as findBookingsByEmail,
    createBooking,
    updateBookingById as findAndUpdateBooking,
    deleteBookingById as removeBookingById
} from "../models/bookings.js";

import { getDb } from '../db/connect.js'; 

import { generateBookingCode } from '../includes/helpers.js';


const getAllBookings = async (req, res) => {

    try {
        let Allbookings;
        
        if (req.user.role === 'admin') {
            Allbookings = await findAllBookings();
        } else {
            Allbookings = req.user.email
                ? await findBookingsByEmail(req.user.email)
                : [];
        }
        // console.log(`bookings returned are ${Allbookings}`);
        return res.status(200).json(Allbookings);
    } catch (error) {
        console.log("Error fetching bookings:", error);

        return res.status(500).json(
            { message: "Unable to fetch bookings" }
        );
    }
};

const showAllBookings = async (req, res) =>{
    const title = 'bookings';
    res.render('bookings', {title});
};

const updateBooking = async (req, res) => {
    try {

        // Check whether the request body is empty
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({
                message: 'Booking update data is required.'
            });
        }

        const isAdmin = req.user.role === 'admin';
        const email = isAdmin ? undefined : req.user.email;

        if (!isAdmin && !email) {
            return res.status(403).json({
                message: 'Forbiden'
            });
        }

        // Update the booking
        const updatedBooking = await findAndUpdateBooking(
            req.params.bookingId,
            req.body,
            email
        );

        // A missing result means the booking either does not exist or is not owned by this user.
        if (!updatedBooking) {
            return res.status(404).json({
                message: 'Booking not found.'
            });
        }

        // Return the updated booking
        return res.status(200).json(updatedBooking);

    } catch (error) {
        console.error('Error updating booking:', error);

        return res.status(500).json({
            message: 'Unable to update booking.'
        });
    }
};

const deleteBooking = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const email = isAdmin ? undefined : req.user.email;

        if (!isAdmin && !email) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        const deletedBooking = await removeBookingById(req.params.bookingId, email);

        if (!deletedBooking) {
            return res.status(404).json({ message: 'Booking not found.' });
        }

        return res.status(204).end();
    } catch (error) {
        console.error('Error deleting booking:', error);
        return res.status(500).json({ message: 'Unable to delete booking.' });
    }
};



const processBookingRequest = async (req, res) => {
   try {
     const booking = {
        id: generateBookingCode(),
        createdAt: new Date().toISOString(),
        ...req.body
    };
    const createdBooking = await createBooking(booking);

    res.redirect(`/trips/confirmation/${createdBooking.id}`);
    // return res.status(201).json(createBooking);
   }catch (error) {
    console.error("Error processing booking request:", error);
    return res.status(500).json({ message: "Unable to process booking request" });
   }
};


const bookingPage = async (req, res) => {
    const { scheduleId } = req.params;

    const db = getDb();
    const schedule = await db.collection('schedules').findOne({ id: Number(scheduleId) });
    const trip = await db.collection('trips').findOne({ id: schedule.tripId });
    const ticketClasses = await db.collection('ticketClasses').find({}).toArray();
    const ticketOptions = ticketClasses.map((ticketClass) => ({
        class: ticketClass.class,
        name: ticketClass.name,
        price: trip.distance * ticketClass.pricePerKm,
        amenities: ticketClass.amenities,
        description: ticketClass.description
    }));
    const tripDistance = trip.distance

    res.render('trips/book', {
        title: 'Book Trip',
        schedule,
        ticketOptions,
        tripDistance
    });
};


export {
    getAllBookings,
    processBookingRequest,
    bookingPage,
    showAllBookings,
    updateBooking,
    deleteBooking
}
