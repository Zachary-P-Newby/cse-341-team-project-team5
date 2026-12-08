// used ai
import * as tripModel from '../models/trips.js';
import { getDb } from '../db/connect.js';
import { getStationById } from '../models/stations.js';


function paginateTripData(data, page=1, query=null, region=null, season=null, limit=10) {
  
  const totalItems = data.length;

  const totalPages = Math.ceil(totalItems / limit);

  const hasPrevPage = page == 1 ? false : true;
  const hasNextPage = page < totalPages ? true : false;

  const result = {
    data: data.slice((page - 1) * limit, page * limit),
    query: {search: query ?? "", region: region ?? "No Filter", season: season ?? "No Filter"},
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      totalItems: totalItems,
      totalPages: totalPages,
      hasNextPage: hasNextPage,
      hasPrevPage: hasPrevPage,

    }
  }

  return result;
}

// get /api/trips returns as a json array
const getAllTrips = async (req, res) => {
    
    const page = req.query.page;
    const region = req.query.region;
    const query = req.query.query;
    const season = req.query.season;
    const limit = req.query.limit;
    
    try {
        const trips = await tripModel.getAllTrips(query, region, season);
        
        const paginatedTrips = paginateTripData(trips, page, query, region, season, limit);
        
        return res.status(200).json(paginatedTrips);
    } catch (error) {
        console.error('Error fetching all trips:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};


const createTrip = async (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ message: "Trip data is required" });
    }

    const {
        id,
        name,
        description,
        region,
        startStation,
        endStation,
        duration,
        distance,
        highlights,
        bestSeason,
        operatingMonths,
        imageUrl,
    } = req.body;
    const tripData = {
        id,
        name,
        description,
        region,
        startStation,
        endStation,
        duration,
        distance,
        highlights,
        bestSeason,
        operatingMonths,
        imageUrl,
    };
    const requiredFields = [
        "id",
        "name",
        "description",
        "region",
        "startStation",
        "endStation",
        "duration",
        "distance",
    ];

    if (requiredFields.some((field) =>
        tripData[field] === undefined || tripData[field] === null || tripData[field] === ""
    )) {
        return res.status(400).json({ message: "Required trip fields are missing" });
    }

    try {
        const tripId = await tripModel.addTrip(tripData);
        return res.status(201).json({
            message: "Trip created successfully",
            id: tripId,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Trip ID is already in use" });
        }

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }

        console.error("Error creating trip:", error);
        return res.status(500).json({ message: "Unable to create trip" });
    }
};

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

const updateTrip = async (req, res) => {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
        return res.status(400).json({ message: "Trip ID is required" });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ message: "Trip update data is required" });
    }

    const allowedFields = [
        "name",
        "description",
        "region",
        "startStation",
        "endStation",
        "duration",
        "distance",
        "highlights",
        "bestSeason",
        "operatingMonths",
        "imageUrl",
    ];
    const updates = { ...req.body };
    const updateFields = Object.keys(updates);

    if (updateFields.length === 0) {
        return res.status(400).json({ message: "Provide at least one field to update" });
    }

    const invalidFields = updateFields.filter((field) => !allowedFields.includes(field));
    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Unsupported trip fields: ${invalidFields.join(", ")}`,
        });
    }

    const stringFields = [
        "name",
        "description",
        "region",
        "startStation",
        "endStation",
        "duration",
        "bestSeason",
        "imageUrl",
    ];
    for (const field of stringFields) {
        if (field in updates) {
            if (typeof updates[field] !== "string") {
                return res.status(400).json({ message: `${field} must be a string` });
            }
            updates[field] = updates[field].trim();
            if (field !== "imageUrl" && !updates[field]) {
                return res.status(400).json({ message: `${field} cannot be empty` });
            }
        }
    }

    if (
        "distance" in updates &&
        (typeof updates.distance !== "number" || !Number.isFinite(updates.distance) || updates.distance < 0)
    ) {
        return res.status(400).json({ message: "distance must be a non-negative number" });
    }

    if (
        "highlights" in updates &&
        (!Array.isArray(updates.highlights) ||
            updates.highlights.some((highlight) => typeof highlight !== "string"))
    ) {
        return res.status(400).json({ message: "highlights must be an array of strings" });
    }

    if (
        "operatingMonths" in updates &&
        (!Array.isArray(updates.operatingMonths) ||
            updates.operatingMonths.some((month) =>
                !Number.isInteger(month) || month < 1 || month > 12
            ))
    ) {
        return res.status(400).json({
            message: "operatingMonths must contain month numbers from 1 to 12",
        });
    }

    try {
        const updatedTrip = await tripModel.updateTripById(id, updates);
        if (!updatedTrip) {
            return res.status(404).json({ message: "Trip not found" });
        }

        return res.status(200).json({
            message: "Trip updated successfully",
            trip: updatedTrip,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Trip ID is already in use" });
        }

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }

        console.error(`Error updating trip "${id}":`, error);
        return res.status(500).json({ message: "Unable to update trip" });
    }
};

const deleteTrip = async (req, res) => {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
        return res.status(400).json({ message: "Trip ID is required" });
    }

    try {
        const deletedTrip = await tripModel.deleteTripById(id);
        if (!deletedTrip) {
            return res.status(404).json({ message: "Trip not found" });
        }

        return res.status(204).end();
    } catch (error) {
        console.error(`Error deleting trip "${id}":`, error);
        return res.status(500).json({ message: "Unable to delete trip" });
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

export {
    createTrip,
    deleteTrip,
    getAllTrips,
    getTripById,
    renderTripDetailsPage,
    renderTripsListPage,
    updateTrip,
};
