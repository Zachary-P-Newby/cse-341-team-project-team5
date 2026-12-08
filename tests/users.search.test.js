import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import app from '../app.js';
import User from '../src/models/schemas/users.js';
import Role from '../src/models/schemas/role.js';

/**
 * Helper to log in via POST /login and persist the express-session cookie.
 */
async function createAuthenticatedAgent(email, password) {
  const agent = request.agent(app);

  const res = await agent
    .post('/login')
    .type('form')
    .send({ email, password });

  if (res.status !== 302 || res.headers.location === '/login') {
    throw new Error(
      `Login failed for ${email}. Status: ${res.status}, Redirect: ${res.headers.location}`
    );
  }

  return agent;
}

describe('User API - Feature Set 2: 3. Pagination, Role Filtering & Search Tests (GET /api/users)', () => {
  let adminAgent;

  beforeEach(async () => {
    // Ensure text index for $text search is built in MongoDB Memory Server
    await User.init();

    let adminRole = await Role.findOne({ name: 'admin' });
    if (!adminRole) {
      adminRole = await Role.create({ name: 'admin' });
    }

    let customerRole = await Role.findOne({ name: 'customer' });
    if (!customerRole) {
      customerRole = await Role.create({ name: 'customer' });
    }

    // Remove any raw starter user so pagination counts are completely deterministic
      await User.deleteMany({});
      
       // Remove any raw starter user so pagination counts are completely deterministic
    await User.deleteMany({});

    // Ensure the text index on name and email exists in the fresh test database
    await User.collection.createIndex({ name: 'text', email: 'text' });


    const passwordHash = await bcrypt.hash('testing', 10);

    // Seed 12 users (2 admins + 10 customers) so pagination exceeds USERS_PER_PAGE = 10
    const usersToSeed = [
      { name: 'Admin Alpha', email: 'admin@example.com', passwordHash, role: adminRole._id },
      { name: 'Admin Beta', email: 'beta.admin@example.com', passwordHash, role: adminRole._id },
      { name: 'Alice Conductor', email: 'alice.conductor@example.com', passwordHash, role: customerRole._id },
      { name: 'Bob Traveler', email: 'bob.traveler@examples.com', passwordHash, role: customerRole._id },
      { name: 'Charlie Commuter', email: 'charlie@example.com', passwordHash, role: customerRole._id },
      { name: 'Diana Express', email: 'diana@example.com', passwordHash, role: customerRole._id },
      { name: 'Evan Railfan', email: 'evan@example.com', passwordHash, role: customerRole._id },
      { name: 'Fiona Station', email: 'fiona@example.com', passwordHash, role: customerRole._id },
      { name: 'George Ticket', email: 'george@example.com', passwordHash, role: customerRole._id },
      { name: 'Hannah Sleeper', email: 'hannah@example.com', passwordHash, role: customerRole._id },
      { name: 'Ian Freight', email: 'ian@example.com', passwordHash, role: customerRole._id },
      { name: 'Julia Scenic', email: 'julia@example.com', passwordHash, role: customerRole._id },
    ];

    await User.insertMany(usersToSeed);

    adminAgent = await createAuthenticatedAgent('admin@example.com', 'testing');
  });

  describe('Pagination (?page=)', () => {
    it('returns page 1 with up to 10 users and accurate pagination metadata by default', async () => {
      const res = await adminAgent.get('/api/users');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(10);

      expect(res.body.pagination).toMatchObject({
        limit: 10,
        totalItems: 12,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      });
    });

    it('returns the remaining users and updated metadata when requesting ?page=2', async () => {
      const res = await adminAgent.get('/api/users?page=2');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);

      expect(res.body.pagination).toMatchObject({
        limit: 10,
        totalItems: 12,
        totalPages: 2,
        hasNextPage: false,
        hasPrevPage: true,
      });
    });
  });

  describe('Role Filtering (?role=)', () => {
    it('filters users by admin role and updates query metadata', async () => {
      const res = await adminAgent.get('/api/users?role=admin');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.query.role).toBe('admin');

      res.body.data.forEach((user) => {
        expect(user.role.name).toBe('admin');
      });
    });

    it('filters users by customer role and updates query metadata', async () => {
      const res = await adminAgent.get('/api/users?role=customer');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(10);
      expect(res.body.query.role).toBe('customer');
      expect(res.body.pagination.totalItems).toBe(10);

      res.body.data.forEach((user) => {
        expect(user.role.name).toBe('customer');
      });
    });
  });

  describe('Keyword Search (?query=)', () => {
    it('searches across display names case-insensitively', async () => {
      const res = await adminAgent.get('/api/users?query=Conductor');

      expect(res.status).toBe(200);
      expect(res.body.query.search).toBe('Conductor');
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Alice Conductor');
    });

    it('searches across email addresses', async () => {
      const res = await adminAgent.get('/api/users?query=traveler');

      expect(res.status).toBe(200);
      expect(res.body.query.search).toBe('traveler');
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].email).toBe('bob.traveler@examples.com');
    });
  });

  describe('Empty Match Handling', () => {
    it('returns 204 No Content when a keyword search matches zero users', async () => {
      const res = await adminAgent.get('/api/users?query=NonExistentUserXYZ123');

      expect(res.status).toBe(204);
    });

    it('returns 204 No Content when filtering by a role that does not exist', async () => {
      const res = await adminAgent.get('/api/users?role=nonexistentrole');

      expect(res.status).toBe(204);
    });
  });
});