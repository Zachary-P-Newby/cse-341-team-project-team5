//src/models/trains.js. 
import train from "./schemas/trains.js";
// import { getDb } from '../db/connect.js';

export async function getTrainById(id) {
  return train.findOne({ id }).lean();
}

export async function getAllTrains() {
  return train.find({}).lean();
}

export async function getPaginatedTrains({ page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.max(1, Number.parseInt(limit, 10) || 10);
  const skip = (safePage - 1) * safeLimit;

  const [data, totalItems] = await Promise.all([
    train.find({}).skip(skip).limit(safeLimit).lean(),
    train.countDocuments({})
  ]);

  const totalPages = Math.ceil(totalItems / safeLimit);

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalItems,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1
    }
  };
}