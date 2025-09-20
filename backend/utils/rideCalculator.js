const moment = require('moment');

/**
 * Calculate estimated ride duration in hours based on pincodes
 * This is a simplified logic for demonstration purposes
 * In production, this would integrate with mapping services
 * 
 * @param {string} fromPincode - Origin pincode
 * @param {string} toPincode - Destination pincode
 * @returns {number} Estimated duration in hours
 */
function calculateRideDuration(fromPincode, toPincode) {
  const fromCode = parseInt(fromPincode);
  const toCode = parseInt(toPincode);
  
  if (isNaN(fromCode) || isNaN(toCode)) {
    throw new Error('Invalid pincode format');
  }
  
  // Simplified formula: absolute difference modulo 24
  const duration = Math.abs(toCode - fromCode) % 24;
  
  // Ensure minimum duration of 1 hour for any ride
  return Math.max(duration, 1);
}

/**
 * Calculate end time based on start time and duration
 * 
 * @param {Date|string} startTime - Start time
 * @param {number} durationHours - Duration in hours
 * @returns {Date} End time
 */
function calculateEndTime(startTime, durationHours) {
  return moment(startTime).add(durationHours, 'hours').toDate();
}

/**
 * Check if two time periods overlap
 * 
 * @param {Date} start1 - Start of first period
 * @param {Date} end1 - End of first period  
 * @param {Date} start2 - Start of second period
 * @param {Date} end2 - End of second period
 * @returns {boolean} True if periods overlap
 */
function doPeriodsOverlap(start1, end1, start2, end2) {
  return start1 < end2 && start2 < end1;
}

/**
 * Validate if start time is valid for booking
 * 
 * @param {Date|string} startTime - Start time to validate
 * @returns {boolean} True if valid
 */
function isValidStartTime(startTime) {
  const start = moment(startTime);
  const now = moment();
  
  // Must be in the future
  if (!start.isAfter(now)) {
    return false;
  }
  
  // Must not be more than 1 year in advance
  if (start.isAfter(now.clone().add(1, 'year'))) {
    return false;
  }
  
  return true;
}

module.exports = {
  calculateRideDuration,
  calculateEndTime,
  doPeriodsOverlap,
  isValidStartTime
};