const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Vehicle name is required'],
    trim: true,
    minlength: [2, 'Vehicle name must be at least 2 characters long'],
    maxlength: [100, 'Vehicle name cannot exceed 100 characters']
  },
  capacityKg: {
    type: Number,
    required: [true, 'Capacity in KG is required'],
    min: [1, 'Capacity must be at least 1 KG'],
    max: [50000, 'Capacity cannot exceed 50,000 KG']
  },
  tyres: {
    type: Number,
    required: [true, 'Number of tyres is required'],
    min: [2, 'Vehicle must have at least 2 tyres'],
    max: [20, 'Vehicle cannot have more than 20 tyres']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for performance
vehicleSchema.index({ capacityKg: 1, isActive: 1 });

// Virtual for formatted capacity
vehicleSchema.virtual('formattedCapacity').get(function() {
  return `${this.capacityKg.toLocaleString()} KG`;
});

// Static method to find available vehicles by capacity
vehicleSchema.statics.findByMinCapacity = function(minCapacity) {
  return this.find({ 
    capacityKg: { $gte: minCapacity }, 
    isActive: true 
  });
};

module.exports = mongoose.model('Vehicle', vehicleSchema);