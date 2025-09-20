const express = require('express');
const Joi = require('joi');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { calculateRideDuration, calculateEndTime, isValidStartTime } = require('../utils/rideCalculator');

const router = express.Router();

// Validation schemas
const vehicleSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  capacityKg: Joi.number().integer().min(1).max(50000).required(),
  tyres: Joi.number().integer().min(2).max(20).required()
});

const availabilitySchema = Joi.object({
  capacityRequired: Joi.number().integer().min(1).required(),
  fromPincode: Joi.string().pattern(/^\d{6}$/).required(),
  toPincode: Joi.string().pattern(/^\d{6}$/).required(),
  startTime: Joi.string().isoDate().required()
});

/**
 * POST /api/vehicles
 * Add a new vehicle to the fleet
 */
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const { error, value } = vehicleSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details.map(d => d.message)
      });
    }

    // Create new vehicle
    const vehicle = new Vehicle(value);
    await vehicle.save();

    res.status(201).json({
      message: 'Vehicle added successfully',
      vehicle: {
        id: vehicle._id,
        name: vehicle.name,
        capacityKg: vehicle.capacityKg,
        tyres: vehicle.tyres,
        isActive: vehicle.isActive,
        createdAt: vehicle.createdAt
      }
    });

  } catch (err) {
    console.error('Error creating vehicle:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create vehicle'
    });
  }
});

/**
 * GET /api/vehicles/available
 * Find available vehicles based on capacity, route and time
 */
router.get('/available', async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = availabilitySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details.map(d => d.message)
      });
    }

    const { capacityRequired, fromPincode, toPincode, startTime } = value;

    // Validate start time
    if (!isValidStartTime(startTime)) {
      return res.status(400).json({
        error: 'Invalid Start Time',
        message: 'Start time must be in the future and within one year'
      });
    }

    // Calculate ride duration and end time
    const estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
    const endTime = calculateEndTime(startTime, estimatedRideDurationHours);

    // Find vehicles with sufficient capacity
    const vehiclesWithCapacity = await Vehicle.findByMinCapacity(capacityRequired);

    if (vehiclesWithCapacity.length === 0) {
      return res.status(200).json({
        message: 'No vehicles found with required capacity',
        availableVehicles: [],
        searchCriteria: {
          capacityRequired,
          fromPincode,
          toPincode,
          startTime,
          estimatedRideDurationHours
        }
      });
    }

    // Filter out vehicles with conflicting bookings
    const availableVehicles = [];
    
    for (const vehicle of vehiclesWithCapacity) {
      const overlappingBookings = await Booking.findOverlappingBookings(
        vehicle._id, 
        new Date(startTime), 
        endTime
      );
      
      if (overlappingBookings.length === 0) {
        availableVehicles.push({
          id: vehicle._id,
          name: vehicle.name,
          capacityKg: vehicle.capacityKg,
          tyres: vehicle.tyres,
          estimatedRideDurationHours
        });
      }
    }

    res.status(200).json({
      message: `Found ${availableVehicles.length} available vehicles`,
      availableVehicles,
      searchCriteria: {
        capacityRequired,
        fromPincode,
        toPincode,
        startTime,
        estimatedRideDurationHours
      }
    });

  } catch (err) {
    console.error('Error finding available vehicles:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to search for available vehicles'
    });
  }
});

/**
 * GET /api/vehicles
 * Get all vehicles (for admin purposes)
 */
router.get('/', async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ isActive: true }).sort({ createdAt: -1 });
    
    res.status(200).json({
      message: `Found ${vehicles.length} vehicles`,
      vehicles: vehicles.map(v => ({
        id: v._id,
        name: v.name,
        capacityKg: v.capacityKg,
        tyres: v.tyres,
        isActive: v.isActive,
        createdAt: v.createdAt
      }))
    });

  } catch (err) {
    console.error('Error fetching vehicles:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch vehicles'
    });
  }
});

module.exports = router;