// used ai
import * as tripModel from '../models/trips.js';
import { getDb } from '../db/connect.js';
import { getStationById } from '../models/stations.js';


// get /api/trips returns as a json array
/*const getAllTrips = async (req, res) => {
    try {
        const trips = await tripModel.getAllTrips();
        return res.status(200).json(trips);
    } catch (error) {
        console.error('Error fetching all trips:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};*/

// GET /api/trips/:id returns a json object
const getTripById = async (req, res) => {
    try {
        const { id } = req.params;
        const trip = await tripModel.getTripById(id);
        if (!trip) {
            return res.status(404).json({ message: 'Trip not found' });
        }

        return res.status(200).json(trip);
    } catch (error) {
        console.error(`Error fetching trip with id "${req.params.id}":`, error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const renderTripDetailsPage = async (req, res, next) => {
    try {
        const tripId = req.params.id;
        const trip = await tripModel.getTripById(tripId);

        if (!trip) {
            const err = new Error('Trip not found');
            err.status = 404;
            return next(err);
            // Alternatively, if your app renders 404s directly instead of using error middleware:
            // return res.status(404).render('errors/404', { title: 'Trip Not Found' });
        }

        const db = getDb();
        trip.schedules = await db.collection('schedules').find({ tripId }).toArray();

        let startStationDetails = await getStationById(trip.startStation);
        
        let endStationDetails = await getStationById(trip.endStation );

        if (!startStationDetails) {
            startStationDetails = {
                error: "Station Unavailable"
            }
        }

        if (!endStationDetails) {
            endStationDetails = {
                error: "Station Unavailable"
            }
        }

        return res.render('trips/details', {
            title: trip.name,
            trip,
            startStationDetails,
            endStationDetails
        });
    } catch (error) {
        return next(error);
    }
};

const renderTripsListPage = (req, res) => {
    res.render('trips/list', {
        title: 'Scenic Train Trips'
    });
};


//working on pagination and sorting

//Check if the value is a positive integer, if not return null, if undefined return defaultValue
const parsePositiveInteger = (value, defaultValue) => {

    if(value === undefined){
        return defaultValue;
    }

    const parsed = Number(value);

    if(!Number.isInteger(parsed) || parsed < 1){
        return null;
    }

    return parsed;
}

 

// GET /api/trips/paginated returns a paginated list of trips
const getAllPaginatedTrips = async (req, res) => {
    try {
        const filter = {};
        const page = parsePositiveInteger(req.query.page, 1);
        const limit = parsePositiveInteger(req.query.limit, 10);

         if(!page || !limit){
            return res.status(400).json({'error': [{field:'pagination', message: 'Page and limit must be positive integers'}]});
        }

        //validate sort field
        const validSortFields = ['name','region',];
        if(req.query.sort && !validSortFields.includes(req.query.sort)){
            return res.status(400).json({'error': [{field:'sort', message: `Invalid sort field. Valid fields are: ${validSortFields.join(', ')}`}]});
        }
        const sortField = req.query.sort || 'name';

        //validate sort order
        const validSortOrders = ['asc', 'desc'];
        if(req.query.order && !validSortOrders.includes(req.query.order)){
            return res.status(400).json({'error': [{field:'order', message: `Invalid sort order. Valid orders are: ${validSortOrders.join(', ')}`}]});
        }  
        const sortOrder = req.query.order || 'desc';

        if(req.query.q !== undefined || req.query.region !== undefined || req.query.bestSeason !== undefined){

            //validating search text
            if (req.query.q !== undefined) {
                if(typeof req.query.q !== 'string') {
                    return res.status(400).json({
                    errors: [{ field: 'q', message: 'Search text must be a single string.' }]
                    });
                }
                const searchText = req.query.q.trim();

                if (!searchText || searchText.length > 100) {
                    return res.status(400).json({
                    errors: [{ field: 'q', message: 'Search text must be between 1 and 100 characters.' }]
                    });
                }

                filter.$text = { $search: searchText };
        
            }

            //validate filter fields
            const allowedRegions = ['hokkaido','kansai','central','northern'];
            const allowedBestSeasons = ['winter','spring','autumn','summer'];

        
            if(req.query.region !== undefined){
                if(typeof req.query.region !== 'string' || !allowedRegions.includes(req.query.region)){
                    return res.status(400).json({
                        errors: [{ field: 'region', message: `Invalid region. Valid regions are: ${allowedRegions.join(', ')}` }]
                    });
                }
                filter.region = req.query.region;
            }

            if(req.query.bestSeason !== undefined){
                if(typeof req.query.bestSeason !== 'string' || !allowedBestSeasons.includes(req.query.bestSeason)){
                    return res.status(400).json({
                        errors: [{ field: 'bestSeason', message: `Invalid season. Valid seasons are: ${allowedBestSeasons.join(', ')}` }]
                    });
                }
                filter.bestSeason = req.query.bestSeason;
            }
        }

        const { trips, totalTrips } = await tripModel.getAllPaginatedTrips({
            filter, 
            page, 
            limit,
            sortField,
            sortOrder
        });

        return res.status(200).json({
            data: trips, 
            query:{
                "search": req.query.q || null,
                "region": req.query.region || null,
                "bestSeason": req.query.bestSeason || null
            },
            pagination: {
                page,
                limit,
                sort: sortField,
                order: sortOrder,
                totalTrips,
                totalPages: Math.ceil(totalTrips / limit),
                hasNextPage: page * limit < totalTrips,
                hasPrevPage: page > 1
            }
        });

    } catch (error) {
        console.error('Error fetching paginated trips:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }


}








export {getTripById, renderTripDetailsPage, renderTripsListPage, getAllPaginatedTrips };
