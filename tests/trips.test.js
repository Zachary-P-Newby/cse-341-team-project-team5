import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';
import tripsSeedData from '../src/db/seeds/trips.json';
import { response } from 'express';
/**
 * Trips API Tests
 * Zachary-P-Newby
 * Written using trains.test.js as a reference
 * 
 * We get the app object from app.js and send http like request to it via supertest
 * 
 */

//Read route tests
describe("GET /api/trips", ()=>{

//Test get all trips, we are expecting an array containg all trips

    //define the test and what we are testing
    test("Returns a successful JSON response containing all trips", async ()=>{
        //send a request to the app using supertest.request
        const response = await request(app).get("/api/trips");
        
        //define what we expect the response to contain AKA what we are testing for
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toHaveProperty('trips');
        expect(response.body.trips).toBeInstanceOf(Array);
    })

    test("Returns the trips from the seed data", async () =>{
        //send a request to the app using supertest.request
        const response = await request(app).get("/api/trips");
        
        

        //define what we expect the response to contain AKA what we are testing for
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('trips');
        expect(response.body.trips).toBeInstanceOf(Array);
        
        tripsSeedData.forEach((trip)=>{
            expect(response.body.trips).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        id: trip.id,
                        name: trip.name,
                        description: trip.description,
                        region: trip.region,
                        startStation: trip.startStation,
                        endStation: trip.endStation,
                        duration: trip.duration,
                        distance: trip.distance,
                        highlights:trip.highlights,
                        operatingMonths: trip.operatingMonths,
                        bestSeason: trip.bestSeason,
                        imageUrl: trip.imageUrl
                        
                    })]));});
    });


});


describe("GET api/trips/[id]", () =>{

    test("Return a specific trip from the database",async () => {

        const response = await request(app).get("/api/trips/sakura-valley");

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toStrictEqual(
            expect.objectContaining(
                {
                id: 'sakura-valley',
                name: 'Sakura Valley Limited',
                description: 'Experience cherry blossom season along scenic river valleys and mountain passes.',
                region: 'kansai',
                startStation: 'osaka',
                endStation: 'wakayama',
                duration: '2.5 hours',
                distance: 63,
                highlights: [ 'Cherry blossom valleys', 'Historic temples', 'Mountain tunnels' ],
                bestSeason: 'spring',
                operatingMonths: [
                    3, 4, 5,  6,
                    7, 8, 9, 10
                ],
                imageUrl: '/images/routes/sakura-valley.png'
                }
            ));


    })

    test("Return a 404 Not Found Error when a Trip that does not exist is requested",async () => {

        const response = await request(app).get("/api/trips/chucksbar&gril");

        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toStrictEqual({"message":"Trip not found"})

    })


})