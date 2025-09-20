const { 
  calculateRideDuration, 
  calculateEndTime, 
  doPeriodsOverlap, 
  isValidStartTime 
} = require('../utils/rideCalculator');

describe('Ride Calculator Utilities', () => {
  describe('calculateRideDuration', () => {
    test('should calculate duration correctly for different pincodes', () => {
      expect(calculateRideDuration('110001', '110005')).toBe(4);
      expect(calculateRideDuration('110005', '110001')).toBe(4); // Absolute difference
      expect(calculateRideDuration('110001', '110025')).toBe(1); // Edge case: 24 % 24 = 0, but minimum is 1
    });

    test('should ensure minimum duration of 1 hour', () => {
      expect(calculateRideDuration('110001', '110001')).toBe(1); // Same pincode
    });

    test('should handle modulo operation correctly', () => {
      expect(calculateRideDuration('110001', '110026')).toBe(1); // 25 % 24 = 1
      expect(calculateRideDuration('110001', '110050')).toBe(1); // 49 % 24 = 1
    });

    test('should throw error for invalid pincodes', () => {
      expect(() => calculateRideDuration('invalid', '110001')).toThrow('Invalid pincode format');
      expect(() => calculateRideDuration('110001', 'invalid')).toThrow('Invalid pincode format');
    });
  });

  describe('calculateEndTime', () => {
    test('should add duration hours to start time', () => {
      const startTime = new Date('2023-10-27T10:00:00Z');
      const duration = 3;
      const endTime = calculateEndTime(startTime, duration);
      
      expect(endTime).toEqual(new Date('2023-10-27T13:00:00Z'));
    });

    test('should handle duration that crosses midnight', () => {
      const startTime = new Date('2023-10-27T23:00:00Z');
      const duration = 2;
      const endTime = calculateEndTime(startTime, duration);
      
      expect(endTime).toEqual(new Date('2023-10-28T01:00:00Z'));
    });
  });

  describe('doPeriodsOverlap', () => {
    test('should detect overlapping periods', () => {
      const start1 = new Date('2023-10-27T10:00:00Z');
      const end1 = new Date('2023-10-27T12:00:00Z');
      const start2 = new Date('2023-10-27T11:00:00Z');
      const end2 = new Date('2023-10-27T13:00:00Z');
      
      expect(doPeriodsOverlap(start1, end1, start2, end2)).toBe(true);
    });

    test('should detect when first period contains second', () => {
      const start1 = new Date('2023-10-27T10:00:00Z');
      const end1 = new Date('2023-10-27T14:00:00Z');
      const start2 = new Date('2023-10-27T11:00:00Z');
      const end2 = new Date('2023-10-27T13:00:00Z');
      
      expect(doPeriodsOverlap(start1, end1, start2, end2)).toBe(true);
    });

    test('should detect when second period contains first', () => {
      const start1 = new Date('2023-10-27T11:00:00Z');
      const end1 = new Date('2023-10-27T13:00:00Z');
      const start2 = new Date('2023-10-27T10:00:00Z');
      const end2 = new Date('2023-10-27T14:00:00Z');
      
      expect(doPeriodsOverlap(start1, end1, start2, end2)).toBe(true);
    });

    test('should not detect overlap for adjacent periods', () => {
      const start1 = new Date('2023-10-27T10:00:00Z');
      const end1 = new Date('2023-10-27T12:00:00Z');
      const start2 = new Date('2023-10-27T12:00:00Z');
      const end2 = new Date('2023-10-27T14:00:00Z');
      
      expect(doPeriodsOverlap(start1, end1, start2, end2)).toBe(false);
    });

    test('should not detect overlap for separate periods', () => {
      const start1 = new Date('2023-10-27T10:00:00Z');
      const end1 = new Date('2023-10-27T12:00:00Z');
      const start2 = new Date('2023-10-27T13:00:00Z');
      const end2 = new Date('2023-10-27T15:00:00Z');
      
      expect(doPeriodsOverlap(start1, end1, start2, end2)).toBe(false);
    });
  });

  describe('isValidStartTime', () => {
    test('should accept future start times', () => {
      const futureTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      expect(isValidStartTime(futureTime)).toBe(true);
    });

    test('should reject past start times', () => {
      const pastTime = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
      expect(isValidStartTime(pastTime)).toBe(false);
    });

    test('should reject current time', () => {
      const currentTime = new Date();
      expect(isValidStartTime(currentTime)).toBe(false);
    });

    test('should reject times more than 1 year in future', () => {
      const farFutureTime = new Date(Date.now() + 366 * 24 * 60 * 60 * 1000); // More than 1 year
      expect(isValidStartTime(farFutureTime)).toBe(false);
    });

    test('should accept time just under 1 year in future', () => {
      const nearFutureTime = new Date(Date.now() + 350 * 24 * 60 * 60 * 1000); // 350 days
      expect(isValidStartTime(nearFutureTime)).toBe(true);
    });
  });
});