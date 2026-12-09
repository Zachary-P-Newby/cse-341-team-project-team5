import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import app from '../app.js';
import User from '../src/models/schemas/users.js';
import Role from '../src/models/schemas/role.js';
import { findUserByEmail } from '../src/models/users.js';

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

describe('User API - Feature Set 2: 2. Write Tests (Create, Update, Delete)', () => {
  let adminUser;
  let standardUser;
  let adminAgent;
  let standardAgent;

    beforeEach(async () => {
    await User.init(); // Ensures unique index on email is active in MongoDB Memory Server

    let adminRole = await Role.findOne({ name: 'admin' });
    if (!adminRole) {
      adminRole = await Role.create({ name: 'admin' });
    }

    let customerRole = await Role.findOne({ name: 'customer' });
    if (!customerRole) {
      customerRole = await Role.create({ name: 'customer' });
    }

    // Normalize any raw seeded user role strings to Role ObjectIds
    await mongoose.connection
      .collection('users')
      .updateMany({ role: 'customer' }, { $set: { role: customerRole._id } });

    const passwordHash = await bcrypt.hash('testing', 10);

    await User.create({
      name: 'admin',
      email: 'admin@example.com',
      passwordHash,
      role: adminRole._id,
    });

    await User.create({
      name: 'Test',
      email: 'test@example.com',
      passwordHash,
      role: customerRole._id,
    });

    adminUser = await findUserByEmail('admin@example.com');
    standardUser = await findUserByEmail('test@example.com');

    adminAgent = await createAuthenticatedAgent('admin@example.com', 'testing');
    standardAgent = await createAuthenticatedAgent('test@example.com', 'testing');
  });

  describe('POST /register (User Creation / Registration)', () => {
    it('creates a new customer user with a hashed password and redirects to /login', async () => {
      const res = await request(app)
        .post('/register')
        .type('form')
        .send({
          name: 'New Rider',
          email: 'newrider@example.com',
          password: 'securePassword123',
          confirmPassword: 'securePassword123',
        });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');

      // Verify saved record in temporary database
      const savedUser = await findUserByEmail('newrider@example.com');
      expect(savedUser).not.toBeNull();
      expect(savedUser.name).toBe('New Rider');
      expect(savedUser.role.name).toBe('customer');
      expect(savedUser.passwordHash).toBeDefined();
      expect(savedUser.passwordHash).not.toBe('securePassword123');
    });

    it('rejects duplicate email registration and redirects back to /register', async () => {
      const res = await request(app)
        .post('/register')
        .type('form')
        .send({
          name: 'Duplicate User',
          email: 'test@example.com',
          password: 'securePassword123',
          confirmPassword: 'securePassword123',
        });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/register');

      const matchingUsers = await User.find({ email: 'test@example.com' });
      expect(matchingUsers).toHaveLength(1);
    });

    it('rejects registration when passwords do not match', async () => {
      const res = await request(app)
        .post('/register')
        .type('form')
        .send({
          name: 'Mismatch User',
          email: 'mismatch@example.com',
          password: 'passwordOne',
          confirmPassword: 'passwordTwo',
        });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/register');

      const savedUser = await findUserByEmail('mismatch@example.com');
      expect(savedUser).toBeNull();
    });
  });

  describe('PUT /api/users/:id (Update User)', () => {
    it('returns 200 and updates own profile when requested by a standard user', async () => {
      const res = await standardAgent
        .put(`/api/users/${standardUser._id}`)
        .send({
          name: 'Updated Test Name',
          email: 'updated.test@example.com',
        });

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Updated Test Name');
      expect(res.body.user.email).toBe('updated.test@example.com');
      expect(res.body.user).not.toHaveProperty('passwordHash');

      // Verify persisted changes in database
      const dbUser = await User.findById(standardUser._id).lean();
      expect(dbUser.name).toBe('Updated Test Name');
      expect(dbUser.email).toBe('updated.test@example.com');
    });

    it('prevents a standard user from escalating their own role to admin', async () => {
      const adminRole = await Role.findOne({ name: 'admin' });

      const res = await standardAgent
        .put(`/api/users/${standardUser._id}`)
        .send({
          name: 'Same User',
          role: adminRole._id.toString(),
        });

      expect(res.status).toBe(200);

      // Confirm role remained customer in the database
      const dbUser = await findUserByEmail('test@example.com');
      expect(dbUser.role.name).toBe('customer');
    });

    it('returns 200 and updates another user when requested by an admin', async () => {
      const res = await adminAgent
        .put(`/api/users/${standardUser._id}`)
        .send({
          name: 'Admin Edited Name',
        });

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Admin Edited Name');

      const dbUser = await User.findById(standardUser._id).lean();
      expect(dbUser.name).toBe('Admin Edited Name');
    });

    it('returns 403 Forbidden when a standard user attempts to update another user', async () => {
      const res = await standardAgent
        .put(`/api/users/${adminUser._id}`)
        .send({
          name: 'Hacked Admin',
        });

      expect(res.status).toBe(403);

      const dbAdmin = await User.findById(adminUser._id).lean();
      expect(dbAdmin.name).toBe('admin');
    });

    it('returns 401 Unauthorized when requested without authentication', async () => {
      const res = await request(app)
        .put(`/api/users/${standardUser._id}`)
        .send({ name: 'Unauthenticated Edit' });

      expect(res.status).toBe(401);
    });

    it('returns 400 Bad Request when provided an invalid user ID or invalid payload', async () => {
      const invalidIdRes = await adminAgent
        .put('/api/users/not-a-valid-id')
        .send({ name: 'Valid Name' });
      expect(invalidIdRes.status).toBe(400);

      const emptyBodyRes = await adminAgent
        .put(`/api/users/${standardUser._id}`)
        .send({});
      expect(emptyBodyRes.status).toBe(400);
    });

    it('returns 404 Not Found when updating a non-existent user ID', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const res = await adminAgent
        .put(`/api/users/${nonExistentId}`)
        .send({ name: 'Ghost User' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/users/:id (Delete User)', () => {
    it('returns 200 and deletes another user when requested by an admin', async () => {
      const res = await adminAgent.delete(`/api/users/${standardUser._id}`);

      expect(res.status).toBe(200);
      expect(res.body.deletedId).toBe(standardUser._id.toString());

      // Verify user no longer exists in database
      const deletedUser = await User.findById(standardUser._id);
      expect(deletedUser).toBeNull();
    });

    it('returns 200 and deletes own account when requested by a standard user', async () => {
      const res = await standardAgent.delete(`/api/users/${standardUser._id}`);

      expect(res.status).toBe(200);
      expect(res.body.deletedId).toBe(standardUser._id.toString());

      const deletedUser = await User.findById(standardUser._id);
      expect(deletedUser).toBeNull();

      // Verify session was destroyed by confirming subsequent auth-required request returns 401
      const followUp = await standardAgent.get('/api/users');
      expect(followUp.status).toBe(401);
    });

    it('returns 403 Forbidden when a standard user attempts to delete another user', async () => {
      const res = await standardAgent.delete(`/api/users/${adminUser._id}`);

      expect(res.status).toBe(403);

      const dbAdmin = await User.findById(adminUser._id);
      expect(dbAdmin).not.toBeNull();
    });

    it('returns 401 Unauthorized when requested without authentication', async () => {
      const res = await request(app).delete(`/api/users/${standardUser._id}`);

      expect(res.status).toBe(401);

      const dbUser = await User.findById(standardUser._id);
      expect(dbUser).not.toBeNull();
    });

    it('returns 400 Bad Request when provided an invalid user ID', async () => {
      const res = await adminAgent.delete('/api/users/invalid-id');
      expect(res.status).toBe(400);
    });

    it('returns 404 Not Found when deleting a non-existent user ID', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const res = await adminAgent.delete(`/api/users/${nonExistentId}`);
      expect(res.status).toBe(404);
    });
  });
});