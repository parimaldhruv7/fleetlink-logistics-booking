const express = require('express');
const Joi = require('joi');
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { calculateRideDuration, calculateEndTime, isValidStartTime } = require('../utils/rideCalculator');

const router = express.Router();

// Validation schema
const bookingSchema = Joi.object({
  vehicleId: Joi.string().required(),
  customerId: Joi.string().min(1).max(100).required(),
  fromPincode: Joi.string().pattern(/^\d{6}$/).required(),
  toPincode: Joi.string().pattern(/^\d{6}$/).required(),
  startTime: Joi.string().isoDate().required()
});

/**
 * POST /api/bookings
 * Create a new vehicle booking
 */
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const { error, value } = bookingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details.map(d => d.message)
      });
    }

    const { vehicleId, customerId, fromPincode, toPincode, startTime } = value;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(400).json({
        error: 'Invalid Vehicle ID',
        message: 'Vehicle ID must be a valid MongoDB ObjectId'
      });
    }

    // Validate start time
    if (!isValidStartTime(startTime)) {
      return res.status(400).json({
        error: 'Invalid Start Time',
        message: 'Start time must be in the future and within one year'
      });
    }

    // Check if vehicle exists and is active
    const vehicle = await Vehicle.findOne({ _id: vehicleId, isActive: true });
    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle Not Found',
        message: 'The specified vehicle does not exist or is not active'
      });
    }

    // Calculate ride duration and end time
    const estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
    const endTime = calculateEndTime(startTime, estimatedRideDurationHours);

    // Critical: Check for conflicting bookings (race condition prevention)
    const overlappingBookings = await Booking.findOverlappingBookings(
      vehicleId,
      new Date(startTime),
      endTime
    );

    if (overlappingBookings.length > 0) {
      return res.status(409).json({
        error: 'Booking Conflict',
        message: 'Vehicle is already booked for the requested time slot',
        conflictingBookings: overlappingBookings.map(b => ({
          bookingId: b._id,
          startTime: b.startTime,
          endTime: b.endTime
        }))
      });
    }

    // Create the booking
    const booking = new Booking({
      vehicleId,
      customerId,
      fromPincode,
      toPincode,
      startTime: new Date(startTime),
      endTime,
      estimatedRideDurationHours
    });

    await booking.save();

    // Populate vehicle details for response
    await booking.populate('vehicleId', 'name capacityKg tyres');

    res.status(201).json({
      message: 'Booking created successfully',
      booking: {
        id: booking._id,
        vehicleId: booking.vehicleId._id,
        vehicleName: booking.vehicleId.name,
        customerId: booking.customerId,
        fromPincode: booking.fromPincode,
        toPincode: booking.toPincode,
        startTime: booking.startTime,
        endTime: booking.endTime,
        estimatedRideDurationHours: booking.estimatedRideDurationHours,
        status: booking.status,
        createdAt: booking.createdAt
      }
    });

  } catch (err) {
    console.error('Error creating booking:', err);
    
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation Error',
        details: Object.values(err.errors).map(e => e.message)
      });
    }
    
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create booking'
    });
  }
});

/**
 * GET /api/bookings
 * Get all bookings (for admin purposes)
 */
router.get('/', async (req, res) => {
  try {
    const { customerId, status } = req.query;
    
    // Build query object
    const query = {};
    if (customerId) query.customerId = customerId;
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('vehicleId', 'name capacityKg tyres')
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: `Found ${bookings.length} bookings`,
      bookings: bookings.map(b => ({
        id: b._id,
        vehicleId: b.vehicleId._id,
        vehicleName: b.vehicleId.name,
        customerId: b.customerId,
        fromPincode: b.fromPincode,
        toPincode: b.toPincode,
        startTime: b.startTime,
        endTime: b.endTime,
        estimatedRideDurationHours: b.estimatedRideDurationHours,
        status: b.status,
        createdAt: b.createdAt,
        canBeCancelled: b.canBeCancelled()
      }))
    });

  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch bookings'
    });
  }
});

/**
 * DELETE /api/bookings/:id
 * Cancel a booking (Bonus feature)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Invalid Booking ID',
        message: 'Booking ID must be a valid MongoDB ObjectId'
      });
    }

    const booking = await Booking.findById(id);
    
    if (!booking) {
      return res.status(404).json({
        error: 'Booking Not Found',
        message: 'The specified booking does not exist'
      });
    }

    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        error: 'Cannot Cancel Booking',
        message: 'Booking cannot be cancelled (either already started or not confirmed)'
      });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.status(200).json({
      message: 'Booking cancelled successfully',
      bookingId: booking._id
    });

  } catch (err) {
    console.error('Error cancelling booking:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to cancel booking'
    });
  }
});

module.exports = router;