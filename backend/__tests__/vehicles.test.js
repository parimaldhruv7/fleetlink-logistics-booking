const request = require('supertest');
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');

// Create a test app without starting the server
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const vehicleRoutes = require('../routes/vehicles');
const bookingRoutes = require('../routes/bookings');

const createTestApp = () => {
  const app = express();
  
  // Security middleware
  app.use(helmet());
  app.use(cors());

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many requests from this IP, please try again later.'
  });
  app.use(limiter);

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/bookings', bookingRoutes);

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'OK', 
      message: 'FleetLink API is running',
      timestamp: new Date().toISOString()
    });
  });

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({ 
      error: 'Route not found',
      message: `Cannot ${req.method} ${req.originalUrl}`
    });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        error: 'Validation Error',
        details: errors
      });
    }
    
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'Duplicate Entry',
        message: 'A record with this information already exists'
      });
    }
    
    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'production' 
        ? 'Something went wrong on our end' 
        : err.message
    });
  });

  return app;
};

describe('Vehicle API Endpoints', () => {
  let app;

  beforeAll(async () => {
    // Connect to test database
    const MONGODB_URI = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/fleetlink_test';
    await mongoose.connect(MONGODB_URI);
    
    // Create test app
    app = createTestApp();
  });

  afterAll(async () => {
    // Clean up and close connection
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections before each test
    await Vehicle.deleteMany({});
    await Booking.deleteMany({});
  });

  describe('POST /api/vehicles', () => {
    test('should create a new vehicle with valid data', async () => {
      const vehicleData = {
        name: 'Test Truck',
        capacityKg: 5000,
        tyres: 6
      };

      const response = await request(app)
        .post('/api/vehicles')
        .send(vehicleData)
        .expect(201);

      expect(response.body.message).toBe('Vehicle added successfully');
      expect(response.body.vehicle.name).toBe(vehicleData.name);
      expect(response.body.vehicle.capacityKg).toBe(vehicleData.capacityKg);
      expect(response.body.vehicle.tyres).toBe(vehicleData.tyres);

      // Verify in database
      const dbVehicle = await Vehicle.findById(response.body.vehicle.id);
      expect(dbVehicle).toBeTruthy();
    });

    test('should reject vehicle with missing required fields', async () => {
      const invalidData = {
        name: 'Test Truck'
        // Missing capacityKg and tyres
      };

      const response = await request(app)
        .post('/api/vehicles')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details).toContain('"capacityKg" is required');
      expect(response.body.details).toContain('"tyres" is required');
    });

    test('should reject vehicle with invalid capacity', async () => {
      const invalidData = {
        name: 'Test Truck',
        capacityKg: -100, // Invalid negative capacity
        tyres: 4
      };

      const response = await request(app)
        .post('/api/vehicles')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('GET /api/vehicles/available', () => {
    let testVehicle1, testVehicle2;

    beforeEach(async () => {
      // Create test vehicles
      testVehicle1 = await Vehicle.create({
        name: 'Small Truck',
        capacityKg: 1000,
        tyres: 4
      });

      testVehicle2 = await Vehicle.create({
        name: 'Large Truck', 
        capacityKg: 5000,
        tyres: 8
      });
    });

    test('should find available vehicles with sufficient capacity', async () => {
      const searchParams = {
        capacityRequired: 2000,
        fromPincode: '110001',
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
      };

      const response = await request(app)
        .get('/api/vehicles/available')
        .query(searchParams)
        .expect(200);

      expect(response.body.availableVehicles).toHaveLength(1);
      expect(response.body.availableVehicles[0].name).toBe('Large Truck');
      expect(response.body.availableVehicles[0].estimatedRideDurationHours).toBe(1); // |110002-110001| % 24 = 1
    });

    test('should exclude vehicles with overlapping bookings', async () => {
      const startTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000); // 4 hours from now

      // Create a conflicting booking for testVehicle2
      await Booking.create({
        vehicleId: testVehicle2._id,
        customerId: 'test-customer',
        fromPincode: '110001',
        toPincode: '110003',
        startTime: startTime,
        endTime: endTime,
        estimatedRideDurationHours: 2
      });

      const searchParams = {
        capacityRequired: 2000,
        fromPincode: '110001',
        toPincode: '110002', 
        startTime: startTime.toISOString()
      };

      const response = await request(app)
        .get('/api/vehicles/available')
        .query(searchParams)
        .expect(200);

      // Should not find any available vehicles (testVehicle2 is booked, testVehicle1 has insufficient capacity)
      expect(response.body.availableVehicles).toHaveLength(0);
    });

    test('should reject invalid pincode format', async () => {
      const invalidParams = {
        capacityRequired: 1000,
        fromPincode: '1100', // Invalid pincode (not 6 digits)
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .get('/api/vehicles/available')
        .query(invalidParams)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });

    test('should reject past start time', async () => {
      const pastTime = new Date(Date.now() - 60 * 60 * 1000).toISOString(); // 1 hour ago

      const invalidParams = {
        capacityRequired: 1000,
        fromPincode: '110001',
        toPincode: '110002',
        startTime: pastTime
      };

      const response = await request(app)
        .get('/api/vehicles/available')
        .query(invalidParams)
        .expect(400);

      expect(response.body.error).toBe('Invalid Start Time');
    });
  });
});