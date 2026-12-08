import mongoose from 'mongoose';
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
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

/**
 * Helper to verify no sensitive auth fields leak into API responses.
 */
function expectNoSensitiveFields(userObj) {
  expect(userObj).toBeDefined();
  expect(userObj).not.toHaveProperty('password');
  expect(userObj).not.toHaveProperty('passwordHash');
  expect(userObj).not.toHaveProperty('refreshToken');
  expect(userObj).not.toHaveProperty('resetToken');
}

describe('User API - Feature Set 2: 1. Read Tests (GET /api/users)', () => {
  let adminUser;
  let standardUser;
  let adminAgent;
  let standardAgent;

  beforeEach(async () => {
    let adminRole = await Role.findOne({ name: 'admin' });
    if (!adminRole) {
      adminRole = await Role.create({ name: 'admin' });
    }

    let customerRole = await Role.findOne({ name: 'customer' });
    if (!customerRole) {
      customerRole = await Role.create({ name: 'customer' });
    }

    // Fix any raw seeded user whose role was inserted as a string instead of a Role ObjectId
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

  it('returns 200 and a sanitized list of all users when requested by an admin', async () => {
    const res = await adminAgent.get('/api/users');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);

    const emails = res.body.data.map((u) => u.email.toLowerCase());
    expect(emails).toContain('admin@example.com');
    expect(emails).toContain('test@example.com');

    res.body.data.forEach((user) => expectNoSensitiveFields(user));
  });

  it('returns 200 and only the signed-in user record when requested by a standard user', async () => {
    const res = await standardAgent.get('/api/users');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].email.toLowerCase()).toBe('test@example.com');
    expect(res.body.data[0].name).toBe('Test');
    expectNoSensitiveFields(res.body.data[0]);
  });

  it('returns 401 Unauthorized when requested without authentication', async () => {
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(401);
  });
});