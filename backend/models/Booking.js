const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: [true, 'Vehicle ID is required']
  },
  customerId: {
    type: String,
    required: [true, 'Customer ID is required'],
    trim: true
  },
  fromPincode: {
    type: String,
    required: [true, 'From pincode is required'],
    match: [/^\d{6}$/, 'Pincode must be exactly 6 digits']
  },
  toPincode: {
    type: String,
    required: [true, 'To pincode is required'],
    match: [/^\d{6}$/, 'Pincode must be exactly 6 digits']
  },
  startTime: {
    type: Date,
    required: [true, 'Start time is required']
  },
  endTime: {
    type: Date,
    required: [true, 'End time is required']
  },
  estimatedRideDurationHours: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'confirmed'
  }
}, {
  timestamps: true
});

// Compound index for time overlap queries
bookingSchema.index({ vehicleId: 1, startTime: 1, endTime: 1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });

// Static method to check for overlapping bookings
bookingSchema.statics.findOverlappingBookings = function(vehicleId, startTime, endTime) {
  return this.find({
    vehicleId: vehicleId,
    status: { $in: ['confirmed', 'in-progress'] },
    $or: [
      // New booking starts during an existing booking
      { startTime: { $lte: startTime }, endTime: { $gt: startTime } },
      // New booking ends during an existing booking  
      { startTime: { $lt: endTime }, endTime: { $gte: endTime } },
      // New booking completely contains an existing booking
      { startTime: { $gte: startTime }, endTime: { $lte: endTime } },
      // Existing booking completely contains the new booking
      { startTime: { $lte: startTime }, endTime: { $gte: endTime } }
    ]
  });
};

// Instance method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  return this.status === 'confirmed' && new Date() < this.startTime;
};

// Pre-save validation
bookingSchema.pre('save', function(next) {
  if (this.startTime >= this.endTime) {
    return next(new Error('Start time must be before end time'));
  }
  
  if (this.startTime < new Date()) {
    return next(new Error('Start time cannot be in the past'));
  }
  
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);