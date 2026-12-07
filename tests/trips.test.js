import { describe, expect, test, expectTypeOf } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import tripsSeedData from '../src/db/seeds/trips.json';
/**
 * Trips API Tests
 * Zachary-P-Newby
 * Written using trains.test.js as a reference
 * 
 * We get the app object from app.js and send http like request to it via supertest
 * 
 */

//test trip for write routes
const testTrip = {
        "id": "test-trip",
        "name": "Test Trip",
        "description": "Test trip for testing purposes.",
        "region": "central",
        "startStation": "Strongbadia",
        "endStation": "Bub's Concession Stand",
        "duration": "1/2 hours",
        "distance": 1,
        "highlights": [
            "The Stick",
            "Marzipan's House",
            "Homestart Stuck in a tree"
        ],
        "bestSeason": "spring",
        "operatingMonths": [
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12
        ],
        "imageUrl": "/images/routes/homestarRunner.png"
    }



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
        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toBeInstanceOf(Array);

    })

    test("Returns the trips from the seed data", async () =>{
        //send a request to the app using supertest.request
        const response = await request(app).get("/api/trips");
        
        

        //define what we expect the response to contain AKA what we are testing for
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toBeInstanceOf(Array);
        
        tripsSeedData.forEach((trip)=>{
            expect(response.body.data).toEqual(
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

    test("Returns a successful JSON response containing all trips in paginated response", async ()=>{
        //send a request to the app using supertest.request
        const response = await request(app).get("/api/trips?page=2&limit=3");
        
        //define what we expect the response to contain AKA what we are testing for
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toBeInstanceOf(Array);

        expect(response.body).toHaveProperty('pagination');
        expect(response.body.pagination).toBeInstanceOf(Object);


        expect(response.body.pagination).toHaveProperty('page');
        expectTypeOf(response.body.pagination.page).toBeNumber();
        expect(response.body.pagination.page).toStrictEqual(2);

        expect(response.body.pagination).toHaveProperty('limit');
        expectTypeOf(response.body.pagination.limit).toBeNumber();
        expect(response.body.pagination.limit).toStrictEqual(3);

        expect(response.body.pagination).toHaveProperty('totalItems');
        expectTypeOf(response.body.pagination.totalItems).toBeNumber();
        expect(response.body.pagination.totalItems).toStrictEqual(6);

        expect(response.body.pagination).toHaveProperty('totalPages');
        expectTypeOf(response.body.pagination.totalPages).toBeNumber();
        expect(response.body.pagination.totalPages).toStrictEqual(2);


        expect(response.body.pagination).toHaveProperty('hasNextPage');
        expectTypeOf(response.body.pagination.hasNextPage).toBeBoolean();
        expect(response.body.pagination.hasNextPage).toBe(false);

        expect(response.body.pagination).toHaveProperty('hasPrevPage');
        expectTypeOf(response.body.pagination.hasPrevPage).toBeBoolean();
        expect(response.body.pagination.hasPrevPage).toBe(true);

        
    })

    test("Returns a successful JSON response containing searched and filtered trips", async ()=>{
        //send a request to the app using supertest.request
        const response = await request(app).get("/api/trips?search=sakura&region=kansai&season=spring");
        
        //define what we expect the response to contain AKA what we are testing for
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toBeInstanceOf(Array);

        expect(response.body).toHaveProperty('query');
        expect(response.body.query).toBeInstanceOf(Object);

        expect(response.body.query).toHaveProperty('search');
        expectTypeOf(response.body.query.search).toBeString();

        expect(response.body.query).toHaveProperty('region');
        expectTypeOf(response.body.query.region).toBeString();

        expect(response.body.query).toHaveProperty('season');
        expectTypeOf(response.body.query.season).toBeString();
        
        expect(response.body).toStrictEqual 
            expect.arrayContaining([
                expect.objectContaining({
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
                })
            ])
        })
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

//Test creating a new trip
describe("POST /api/trips", ()=>{

    test("Return a 201 response for creating a new trip", async ()=>{

        const agent = request.agent(app);

        const loginResponse = await agent
        .post("/api/login")
        .send({
            email: "admin@example.com",
            password: "testing"
        });


        expect(loginResponse.status).toBe(200);

        const response = await agent
        .post("/api/trips")
        .send(testTrip)

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe("Trip created successfully");
        expect(response.body).toHaveProperty("id");
        expect(response.body.id).toBe(testTrip.id);

        const databaseCheckResponse = await request(app).get("/api/trips/test-trip");

        expect(databaseCheckResponse.status).toBe(200);
        expect(databaseCheckResponse.headers['content-type']).toContain('application/json');
        expect(databaseCheckResponse.body).toStrictEqual(expect.objectContaining(testTrip));


    });

})


//Test updating a new trip
describe("PUT /api/trips", ()=>{

    test("Return a 200 response for updating a trip", async ()=>{

        const agent = request.agent(app);

        const loginResponse = await agent
        .post("/api/login")
        .send({
            email: "admin@example.com",
            password: "testing"
        });


        expect(loginResponse.status).toBe(200);

        const response = await agent
        .put("/api/trips/sakura-valley")
        .send({description: "Test - Replacement description"})

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("message");
        expect(response.body.message).toBe("Trip updated successfully");
        expect(response.body).toHaveProperty("trip");
        expect(response.body.id).toBe(testTrip.trip);

        const databaseCheckResponse = await request(app).get("/api/trips/sakura-valley");

        expect(databaseCheckResponse.status).toBe(200);
        expect(databaseCheckResponse.headers['content-type']).toContain('application/json');
        expect(databaseCheckResponse.body).toStrictEqual(
            expect.objectContaining(
                {
                id: 'sakura-valley',
                name: 'Sakura Valley Limited',
                description: "Test - Replacement description",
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


    });


    test("Return a 404 Not Found Error when attempting to update a non-existing trip",async () => {

        const agent = request.agent(app);

        const loginResponse = await agent
        .post("/api/login")
        .send({
            email: "admin@example.com",
            password: "testing"
        });


        expect(loginResponse.status).toBe(200);

        const response = await agent
        .put("/api/trips/does-not-exist")
        .send({description: "Test - Replacement description"})


        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toStrictEqual({"message":"Trip not found"})

    })

})

//test deleting a trip
describe("DELETE /api/trips", ()=>{

    test("Return a 203 response for deleting a trip", async ()=>{

        const agent = request.agent(app);

        const loginResponse = await agent
        .post("/api/login")
        .send({
            email: "admin@example.com",
            password: "testing"
        });


        expect(loginResponse.status).toBe(200);

        const response = await agent.delete("/api/trips/gorge-explorer")

        expect(response.status).toBe(204);


        const databaseCheckResponse = await request(app).get("/api/trips/gorge-explorer");

        expect(databaseCheckResponse.status).toBe(404);
        expect(databaseCheckResponse.headers['content-type']).toContain('application/json');
        expect(databaseCheckResponse.body).toStrictEqual({"message":"Trip not found"})


    });

    test("Return a 404 Not Found Error when attempting to delete a non-existing trip",async () => {

        const agent = request.agent(app);

        const loginResponse = await agent
        .post("/api/login")
        .send({
            email: "admin@example.com",
            password: "testing"
        });


        expect(loginResponse.status).toBe(200);

        const response = await agent
        .delete("/api/trips/does-not-exist");


        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toStrictEqual({"message":"Trip not found"})

    })

})