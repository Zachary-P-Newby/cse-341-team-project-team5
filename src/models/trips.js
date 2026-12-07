// used ai
import Trip from './schemas/trips.js';


// gets all trips from database
// returns an array 
const getAllTrips = async (query = "", region = null, season = null) => {

  const filter = {};

  if (query.trim()) {
    filter.$text = { $search: query };
  }

  if (region) {
    filter.region = region;
  }

  if (season) {
    filter.bestSeason = season;
  }


  return Trip.find(filter)
    .sort({ name: 1 })
    .lean();

};

const addTrip = async (tripData)=>{
  const trip = await Trip.create(tripData);

  return trip.id;
}

const updateTripById = (id, tripData) => {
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
  const updates = Object.fromEntries(
    Object.entries(tripData).filter(([field]) => allowedFields.includes(field))
  );

  return Trip.findOneAndUpdate(
    { id },
    { $set: updates },
    { returnDocument: "after", runValidators: true }
  ).lean();
};

const deleteTripById = (id) => {
  return Trip.findOneAndDelete({ id }).lean();
};


// returns a single trip 
const getTripById = async (id) => {
  if (!id || typeof id !== 'string') {
    return null;
  }

  return await Trip.findOne({ id: id.trim() });
};

export { getAllTrips, getTripById, addTrip, updateTripById, deleteTripById };