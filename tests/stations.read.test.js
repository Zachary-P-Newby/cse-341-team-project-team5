import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import seededTrips from '../src/db/seeds/trips.json' with { type: 'json' };
import seededStations from '../src/db/seeds/stations.json' with { type: 'json' };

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
    expect(response.body).toEqual(expect.objectContaining({ id: 'nagoya' }));
  });

  test('returns 404 with a meaningful error for a station that does not exist', async () => {
    const response = await request(app).get('/api/stations/testing-station');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body.error).toContain('Station Not Found');
  });
});

describe('Trip and station relationships', () => {
  test('returns a known trip with valid origin and destination stations', async () => {
    const tripResponse = await request(app).get('/api/trips/alpine-panorama');

    const seededTrip = seededTrips.find((trip) => trip.id === 'alpine-panorama');

    expect(seededTrip).toBeDefined();
    expect(tripResponse.status).toBe(200);
    expect(tripResponse.headers['content-type']).toContain('application/json');
    expect(tripResponse.body).toEqual(expect.objectContaining({
      id: seededTrip.id,
      startStation: seededTrip.startStation,
      endStation: seededTrip.endStation
    }));

    const originStation = seededStations.find((station) => station.id === seededTrip.startStation);
    const destinationStation = seededStations.find((station) => station.id === seededTrip.endStation);

    expect(originStation).toBeDefined();
    expect(destinationStation).toBeDefined();
  });

  test('returns 404 with a meaningful error for a trip that does not exist', async () => {
    const response = await request(app).get('/api/trips/testing-trip');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body.message).toContain('Trip not found');
  });
});
