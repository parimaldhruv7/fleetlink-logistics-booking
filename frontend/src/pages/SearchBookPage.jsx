import React, { useState } from 'react'
import { Search, MapPin, Clock, Truck, Calendar, AlertCircle, CheckCircle, Loader } from 'lucide-react'
import DatePicker from 'react-datepicker'
import toast from 'react-hot-toast'
import api from '../services/api'
import "react-datepicker/dist/react-datepicker.css"

const SearchBookPage = () => {
  const [searchForm, setSearchForm] = useState({
    capacityRequired: '',
    fromPincode: '',
    toPincode: '',
    startTime: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours from now
  })
  const [availableVehicles, setAvailableVehicles] = useState([])
  const [searchCriteria, setSearchCriteria] = useState(null)
  const [loading, setLoading] = useState(false)
  const [bookingLoading, setBookingLoading] = useState(null)
  const [errors, setErrors] = useState({})
  const [hasSearched, setHasSearched] = useState(false)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setSearchForm(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handleDateChange = (date) => {
    setSearchForm(prev => ({
      ...prev,
      startTime: date
    }))
    
    if (errors.startTime) {
      setErrors(prev => ({
        ...prev,
        startTime: ''
      }))
    }
  }

  const validateSearchForm = () => {
    const newErrors = {}

    if (!searchForm.capacityRequired) {
      newErrors.capacityRequired = 'Capacity requirement is required'
    } else if (parseInt(searchForm.capacityRequired) < 1) {
      newErrors.capacityRequired = 'Capacity must be at least 1 KG'
    }

    if (!searchForm.fromPincode) {
      newErrors.fromPincode = 'From pincode is required'
    } else if (!/^\d{6}$/.test(searchForm.fromPincode)) {
      newErrors.fromPincode = 'Pincode must be exactly 6 digits'
    }

    if (!searchForm.toPincode) {
      newErrors.toPincode = 'To pincode is required'
    } else if (!/^\d{6}$/.test(searchForm.toPincode)) {
      newErrors.toPincode = 'Pincode must be exactly 6 digits'
    }

    if (!searchForm.startTime) {
      newErrors.startTime = 'Start time is required'
    } else if (new Date(searchForm.startTime) <= new Date()) {
      newErrors.startTime = 'Start time must be in the future'
    }

    if (searchForm.fromPincode === searchForm.toPincode) {
      newErrors.toPincode = 'Destination must be different from origin'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    
    if (!validateSearchForm()) {
      toast.error('Please fix the form errors before searching')
      return
    }

    setLoading(true)
    setHasSearched(false)

    try {
      const queryParams = {
        capacityRequired: parseInt(searchForm.capacityRequired),
        fromPincode: searchForm.fromPincode,
        toPincode: searchForm.toPincode,
        startTime: searchForm.startTime.toISOString()
      }

      const response = await api.get('/vehicles/available', { params: queryParams })
      
      setAvailableVehicles(response.data.availableVehicles || [])
      setSearchCriteria(response.data.searchCriteria)
      setHasSearched(true)
      
      if (response.data.availableVehicles?.length === 0) {
        toast.error('No vehicles available for the specified criteria')
      } else {
        toast.success(`Found ${response.data.availableVehicles.length} available vehicles`)
      }

    } catch (error) {
      console.error('Error searching vehicles:', error)
      
      if (error.response?.data?.details) {
        const backendErrors = {}
        error.response.data.details.forEach(detail => {
          if (detail.includes('capacityRequired')) backendErrors.capacityRequired = detail
          if (detail.includes('fromPincode')) backendErrors.fromPincode = detail
          if (detail.includes('toPincode')) backendErrors.toPincode = detail
          if (detail.includes('startTime')) backendErrors.startTime = detail
        })
        setErrors(backendErrors)
      }
      
      toast.error(error.response?.data?.message || 'Failed to search vehicles')
      setAvailableVehicles([])
      setHasSearched(true)
    } finally {
      setLoading(false)
    }
  }

  const handleBookVehicle = async (vehicle) => {
    setBookingLoading(vehicle.id)

    try {
      // Generate a customer ID (in production, this would come from authentication)
      const customerId = `customer-${Date.now()}`

      const bookingData = {
        vehicleId: vehicle.id,
        customerId: customerId,
        fromPincode: searchForm.fromPincode,
        toPincode: searchForm.toPincode,
        startTime: searchForm.startTime.toISOString()
      }

      const response = await api.post('/bookings', bookingData)
      
      toast.success(
        `Booking confirmed! Vehicle "${vehicle.name}" booked successfully.`,
        { duration: 6000 }
      )
      
      // Remove the booked vehicle from available list
      setAvailableVehicles(prev => prev.filter(v => v.id !== vehicle.id))
      
      console.log('Booking created:', response.data.booking)

    } catch (error) {
      console.error('Error booking vehicle:', error)
      
      if (error.response?.status === 409) {
        toast.error('Vehicle became unavailable. Please search again.')
        // Refresh the search to get updated availability
        handleSearch({ preventDefault: () => {} })
      } else if (error.response?.status === 404) {
        toast.error('Vehicle not found. It may have been removed.')
      } else {
        toast.error(error.response?.data?.message || 'Failed to book vehicle')
      }
    } finally {
      setBookingLoading(null)
    }
  }

  const formatDateTime = (date) => {
    return new Date(date).toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const popularRoutes = [
    { from: '110001', to: '110005', label: 'New Delhi to Central Delhi' },
    { from: '400001', to: '400070', label: 'Mumbai Fort to Andheri' },
    { from: '560001', to: '560100', label: 'Bangalore Central to Electronic City' },
    { from: '600001', to: '600028', label: 'Chennai Central to T.Nagar' }
  ]

  const handleQuickRoute = (route) => {
    setSearchForm(prev => ({
      ...prev,
      fromPincode: route.from,
      toPincode: route.to
    }))
    setErrors({})
  }

  return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto">
            <Search className="h-8 w-8 text-success-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Search & Book Vehicles</h1>
          <p className="text-gray-600">
            Find available vehicles based on capacity, route, and time requirements
          </p>
        </div>

        {/* Search Form - now full width and above results */}
        <div className="w-full max-w-2xl mx-auto mt-8">
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Search Criteria</h2>
            <form onSubmit={handleSearch} className="space-y-4">
              {/* Capacity Required */}
              <div className="form-group">
                <label htmlFor="capacityRequired" className="form-label">
                  <div className="flex items-center space-x-2">
                    <Truck className="h-4 w-4" />
                    <span>Capacity Required (KG) *</span>
                  </div>
                </label>
                <input
                  type="number"
                  id="capacityRequired"
                  name="capacityRequired"
                  value={searchForm.capacityRequired}
                  onChange={handleInputChange}
                  className={`form-input ${errors.capacityRequired ? 'border-error-500' : ''}`}
                  placeholder="e.g., 5000"
                  min="1"
                />
                {errors.capacityRequired && (
                  <div className="form-error flex items-center space-x-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{errors.capacityRequired}</span>
                  </div>
                )}
              </div>

              {/* From Pincode */}
              <div className="form-group">
                <label htmlFor="fromPincode" className="form-label">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>From Pincode *</span>
                  </div>
                </label>
                <input
                  type="text"
                  id="fromPincode"
                  name="fromPincode"
                  value={searchForm.fromPincode}
                  onChange={handleInputChange}
                  className={`form-input ${errors.fromPincode ? 'border-error-500' : ''}`}
                  placeholder="e.g., 110001"
                  maxLength="6"
                />
                {errors.fromPincode && (
                  <div className="form-error flex items-center space-x-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{errors.fromPincode}</span>
                  </div>
                )}
              </div>

              {/* To Pincode */}
              <div className="form-group">
                <label htmlFor="toPincode" className="form-label">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>To Pincode *</span>
                  </div>
                </label>
                <input
                  type="text"
                  id="toPincode"
                  name="toPincode"
                  value={searchForm.toPincode}
                  onChange={handleInputChange}
                  className={`form-input ${errors.toPincode ? 'border-error-500' : ''}`}
                  placeholder="e.g., 110005"
                  maxLength="6"
                />
                {errors.toPincode && (
                  <div className="form-error flex items-center space-x-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{errors.toPincode}</span>
                  </div>
                )}
              </div>

              {/* Start Time */}
              <div className="form-group">
                <label className="form-label">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4" />
                    <span>Start Date & Time *</span>
                  </div>
                </label>
                <DatePicker
                  selected={searchForm.startTime}
                  onChange={handleDateChange}
                  showTimeSelect
                  dateFormat="Pp"
                  minDate={new Date()}
                  maxDate={new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)}
                  className={`form-input w-full ${errors.startTime ? 'border-error-500' : ''}`}
                  placeholderText="Select date and time"
                />
                {errors.startTime && (
                  <div className="form-error flex items-center space-x-1">
                    <AlertCircle className="h-4 w-4" />
                    <span>{errors.startTime}</span>
                  </div>
                )}
              </div>

              {/* Search Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="loading-spinner w-4 h-4"></div>
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>Search Available Vehicles</span>
                  </>
                )}
              </button>
          </form>

          {/* Popular Routes */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-medium text-gray-900 mb-3">Popular Routes</h3>
            <div className="space-y-2">
              {popularRoutes.map((route, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickRoute(route)}
                  className="w-full text-left p-2 text-sm rounded-lg hover:bg-gray-100 transition-colors duration-200"
                >
                  <div className="font-medium text-gray-900">{route.from} → {route.to}</div>
                  <div className="text-gray-600 text-xs">{route.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Search Results - full width below form */}
      <div className="w-full max-w-4xl mx-auto mt-10">
        {hasSearched && searchCriteria && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="text-sm font-medium text-blue-900 mb-2">Search Results</h3>
            <div className="text-sm text-blue-800 space-y-1">
              <p>Capacity: {searchCriteria.capacityRequired?.toLocaleString()} KG</p>
              <p>Route: {searchCriteria.fromPincode} → {searchCriteria.toPincode}</p>
              <p>Start Time: {formatDateTime(searchCriteria.startTime)}</p>
              <p>Estimated Duration: {searchCriteria.estimatedRideDurationHours} hours</p>
            </div>
          </div>
        )}

        {hasSearched && availableVehicles.length === 0 && (
          <div className="card p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Vehicles Available</h3>
            <p className="text-gray-600 mb-4">
              No vehicles match your search criteria. Try adjusting your requirements.
            </p>
            <div className="text-sm text-gray-500">
              <p>Suggestions:</p>
              <ul className="mt-1 space-y-1">
                <li>• Reduce capacity requirements</li>
                <li>• Try a different time slot</li>
                <li>• Check if vehicles are available for your route</li>
              </ul>
            </div>
          </div>
        )}

        {availableVehicles.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Available Vehicles ({availableVehicles.length})
            </h2>
            <div className="grid gap-6">
              {availableVehicles.map((vehicle) => (
                <div key={vehicle.id} className="card p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                          <Truck className="h-6 w-6 text-primary-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{vehicle.name}</h3>
                          <div className="text-sm text-gray-600">
                            {vehicle.capacityKg?.toLocaleString()} KG Capacity • {vehicle.tyres} Tyres
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Clock className="h-4 w-4" />
                          <span>Duration: {vehicle.estimatedRideDurationHours} hours</span>
                        </div>
                        <div className="flex items-center space-x-2 text-gray-600">
                          <CheckCircle className="h-4 w-4 text-success-500" />
                          <span>Available</span>
                        </div>
                      </div>

                      {searchCriteria && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm">
                          <div className="font-medium text-gray-900 mb-1">Route Details:</div>
                          <div className="text-gray-600">
                            {searchCriteria.fromPincode} → {searchCriteria.toPincode}
                          </div>
                          <div className="text-gray-600">
                            {formatDateTime(searchCriteria.startTime)}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="ml-6 flex flex-col items-end space-y-3">
                      <button
                        onClick={() => handleBookVehicle(vehicle)}
                        disabled={bookingLoading === vehicle.id}
                        className="btn btn-primary flex items-center space-x-2"
                      >
                        {bookingLoading === vehicle.id ? (
                          <>
                            <div className="loading-spinner w-4 h-4"></div>
                            <span>Booking...</span>
                          </>
                        ) : (
                          <>
                            <Calendar className="h-4 w-4" />
                            <span>Book Now</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SearchBookPage