// used ai
import Trip from './schemas/trips.js';


// gets all trips from database
// returns an array 

/*
const getAllTrips = async () => {
  return await Trip.find({});
};*/


// returns a single trip 
const getTripById = async (id) => {
  if (!id || typeof id !== 'string') {
    return null;
  }

  return await Trip.findOne({ id: id.trim() });
};

//return All pagnated trips

const getAllPaginatedTrips = async (options) => {
  const { filter, page, limit, sortField, sortOrder } = options;
  const skip = (page - 1) * limit;

  const sortOptions = {};
  if (sortField) {
    sortOptions[sortField] = sortOrder === 'asc' ? 1 : -1;
  }

  const [trips, totalTrips] = await Promise.all([
    Trip.find(filter).sort(sortOptions).skip(skip).limit(limit),
    Trip.countDocuments(filter)
  ]);

  return {
    trips,
    totalTrips, 
}
}

export {getTripById, getAllPaginatedTrips}