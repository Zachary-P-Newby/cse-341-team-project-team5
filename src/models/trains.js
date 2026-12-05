import train from "./schemas/trains.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSortOption(sortParam) {
  const rawSort = Array.isArray(sortParam) ? sortParam[0] : sortParam;
  const sortValue = typeof rawSort === "string" ? rawSort.trim() : "";

  switch (sortValue) {
    case "name":
      return { sortObj: { name: 1 }, normalizedSort: "name" };
    case "-name":
      return { sortObj: { name: -1 }, normalizedSort: "-name" };
     case "maxSpeedKmh":
    return { sortObj: { maxSpeedKmh: 1, name: 1 }, normalizedSort: "maxSpeedKmh" };
  case "-maxSpeedKmh":
    return { sortObj: { maxSpeedKmh: -1, name: 1 }, normalizedSort: "-maxSpeedKmh" };
  case "capacity":
    return { sortObj: { capacity: 1, name: 1 }, normalizedSort: "capacity" };
  case "-capacity":
    return { sortObj: { capacity: -1, name: 1 }, normalizedSort: "-capacity" };
 
    default:
      return { sortObj: { name: 1 }, normalizedSort: "name" };
  }
}

export async function getTrainById(id) {
  return train.findOne({ id }).lean();
}

export async function getAllTrains() {
  return train.find({}).lean();
}

export async function getPaginatedTrains({
  page = 1,
  limit = 10,
  search = "",
  type = "",
  powerSource = "",
  sort = "name" } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.max(1, Number.parseInt(limit, 10) || 10);
  const skip = (safePage - 1) * safeLimit;

  const trimmedSearch = typeof search === "string" ? search.trim() : "";
  const trimmedType = typeof type === "string" ? type.trim() : "";
  const trimmedPowerSource = typeof powerSource === "string" ? powerSource.trim() : "";

  const filter = {};

  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), "i");
    filter.$or = [
      { name: regex },
      { operator: regex },
      { bestFor: regex },
      { description: regex }
    ];
  }

  if (trimmedType) {
    filter.type = trimmedType;
  }

  if (trimmedPowerSource) {
    filter.powerSource = trimmedPowerSource;
  }

  const { sortObj, normalizedSort } = buildSortOption(sort);

  const [data, totalItems] = await Promise.all([
    train.find(filter).sort(sortObj).skip(skip).limit(safeLimit).lean(),
    train.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalItems / safeLimit);

  return {
    data,
    query: {
      search: trimmedSearch,
      type: trimmedType,
      powerSource: trimmedPowerSource,
      sort: normalizedSort
    },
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
