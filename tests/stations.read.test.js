import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Station API (GET /api/stations)', () => {
  test('returns 200 and all stations', async () => {
    const response = await request(app).get('/api/stations');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toBeInstanceOf(Array);
  });

  test('returns 200 for known station is nagoya', async () => {
    const response = await request(app).get('/api/stations/nagoya');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual(expect.objectContaining({
      id: 'nagoya'
    }));
  });

  test('returns 404 with a meaningful error for a station that does not exist', async () => {
    const response = await request(app).get('/api/stations/testing-station');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body.error).toContain('Station Not Found');
  });
});
