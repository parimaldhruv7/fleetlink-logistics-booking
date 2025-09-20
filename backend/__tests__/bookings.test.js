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

describe('Booking API Endpoints', () => {
  let testVehicle;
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
    // Clear collections and create test vehicle
    await Vehicle.deleteMany({});
    await Booking.deleteMany({});

    testVehicle = await Vehicle.create({
      name: 'Test Truck',
      capacityKg: 5000,
      tyres: 6
    });
  });

  describe('POST /api/bookings', () => {
    test('should create booking successfully with valid data', async () => {
      const bookingData = {
        vehicleId: testVehicle._id.toString(),
        customerId: 'customer-123',
        fromPincode: '110001',
        toPincode: '110005',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() // 2 hours from now
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(bookingData)
        .expect(201);

      expect(response.body.message).toBe('Booking created successfully');
      expect(response.body.booking.vehicleId).toBe(testVehicle._id.toString());
      expect(response.body.booking.customerId).toBe(bookingData.customerId);
      expect(response.body.booking.estimatedRideDurationHours).toBe(4); // |110005-110001| % 24 = 4

      // Verify in database
      const dbBooking = await Booking.findById(response.body.booking.id);
      expect(dbBooking).toBeTruthy();
      expect(dbBooking.status).toBe('confirmed');
    });

    test('should reject booking with invalid vehicle ID', async () => {
      const invalidBookingData = {
        vehicleId: 'invalid-id',
        customerId: 'customer-123',
        fromPincode: '110001',
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(invalidBookingData)
        .expect(400);

      expect(response.body.error).toBe('Invalid Vehicle ID');
    });

    test('should reject booking for non-existent vehicle', async () => {
      const nonExistentVehicleId = new mongoose.Types.ObjectId();
      const bookingData = {
        vehicleId: nonExistentVehicleId.toString(),
        customerId: 'customer-123',
        fromPincode: '110001',
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(bookingData)
        .expect(404);

      expect(response.body.error).toBe('Vehicle Not Found');
    });

    test('should reject overlapping bookings', async () => {
      const startTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      
      // Create first booking
      const firstBookingData = {
        vehicleId: testVehicle._id.toString(),
        customerId: 'customer-1',
        fromPincode: '110001',
        toPincode: '110003', // Duration: 2 hours
        startTime: startTime.toISOString()
      };

      await request(app)
        .post('/api/bookings')
        .send(firstBookingData)
        .expect(201);

      // Attempt overlapping booking
      const overlappingBookingData = {
        vehicleId: testVehicle._id.toString(),
        customerId: 'customer-2',
        fromPincode: '110001',
        toPincode: '110002', // Duration: 1 hour, overlaps with first booking
        startTime: new Date(startTime.getTime() + 60 * 60 * 1000).toISOString() // 1 hour after first booking starts
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(overlappingBookingData)
        .expect(409);

      expect(response.body.error).toBe('Booking Conflict');
      expect(response.body.conflictingBookings).toHaveLength(1);
    });

    test('should reject booking with past start time', async () => {
      const pastTime = new Date(Date.now() - 60 * 60 * 1000).toISOString(); // 1 hour ago

      const bookingData = {
        vehicleId: testVehicle._id.toString(),
        customerId: 'customer-123',
        fromPincode: '110001',
        toPincode: '110002',
        startTime: pastTime
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(bookingData)
        .expect(400);

      expect(response.body.error).toBe('Invalid Start Time');
    });

    test('should reject booking with invalid pincode format', async () => {
      const bookingData = {
        vehicleId: testVehicle._id.toString(),
        customerId: 'customer-123',
        fromPincode: '1100', // Invalid pincode
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      };

      const response = await request(app)
        .post('/api/bookings')
        .send(bookingData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('DELETE /api/bookings/:id', () => {
    let testBooking;

    beforeEach(async () => {
      // Create a test booking
      testBooking = await Booking.create({
        vehicleId: testVehicle._id,
        customerId: 'customer-123',
        fromPincode: '110001',
        toPincode: '110002',
        startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        endTime: new Date(Date.now() + 3 * 60 * 60 * 1000), // 3 hours from now
        estimatedRideDurationHours: 1
      });
    });

    test('should cancel booking successfully', async () => {
      const response = await request(app)
        .delete(`/api/bookings/${testBooking._id}`)
        .expect(200);

      expect(response.body.message).toBe('Booking cancelled successfully');

      // Verify in database
      const dbBooking = await Booking.findById(testBooking._id);
      expect(dbBooking.status).toBe('cancelled');
    });

    test('should reject cancellation of non-existent booking', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .delete(`/api/bookings/${nonExistentId}`)
        .expect(404);

      expect(response.body.error).toBe('Booking Not Found');
    });

    test('should reject cancellation with invalid booking ID', async () => {
      const response = await request(app)
        .delete('/api/bookings/invalid-id')
        .expect(400);

      expect(response.body.error).toBe('Invalid Booking ID');
    });
  });
});