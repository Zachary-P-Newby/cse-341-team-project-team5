import { bookingPage, processBookingRequest } from '../controllers/bookings.js';
import confirmationPage from './confirm.js';

import { Router } from 'express';
import { renderTripDetailsPage } from '../controllers/trips.js';



async function listTripsPage(req, res){

    res.render('trips/list', {
        title: 'Scenic Train Trips',
    });
};


const router = Router();

// List all trips
router.get('/', listTripsPage);

// Trip details page
router.get('/:id', renderTripDetailsPage );

// Book ticket 
router.get('/booking/:scheduleId', bookingPage);
router.post('/book', processBookingRequest);

// Booking confirmation page
router.get('/confirmation/:bookingId', confirmationPage);

export default router;
