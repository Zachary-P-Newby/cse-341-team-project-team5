import trips from './seeds/trips.json' with { type: 'json' };
import schedules from './seeds/schedules.json' with { type: 'json' };
import stations from './seeds/stations.json' with { type: 'json' };
import ticketClasses from './seeds/ticket-classes.json' with { type: 'json' };
import trains from './seeds/trains.json' with { type: 'json' };
import roles from './seeds/roles.json' with { type: 'json' };
import users from './seeds/users.json'  with { type: 'json' };

const starterCollections = [
  ['trips', trips],
  ['schedules', schedules],
  ['stations', stations],
  ['ticketClasses', ticketClasses],
  ['trains', trains],
  ['roles', roles],
  ['users', users]
];

const initializeDatabase = async (db) => {
  if (!db) {
    throw new Error('A database connection is required to initialize data.');
  }

  for (const [collectionName, documents] of starterCollections) {
    const collection = db.collection(collectionName);
    await collection.deleteMany({});
    await collection.insertMany(documents);
  }

  const usersCollection = db.collection("users");
  await usersCollection.deleteMany({});

  const roleDocs = await db.collection("roles").find().toArray();
  const roleIdByName = new Map(roleDocs.map(({ name, _id }) => [name, _id]));

  const usersWithRoleIds = users.map(({ role, ...user }) => {
    const roleId = roleIdByName.get(role);

    if (!roleId) {
      throw new Error(`Unknown role "${role}" for user "${user.email}"`);
    }

    return { ...user, role: roleId };
  });

  await usersCollection.insertMany(usersWithRoleIds);

  const confirmations = db.collection('confirmations');
  await confirmations.deleteMany({});
  await confirmations.createIndex({ id: 1 }, { unique: true });
};

export { initializeDatabase, starterCollections };
