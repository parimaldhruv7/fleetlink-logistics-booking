import React, { useState, useEffect } from 'react'
import { Calendar, Truck, MapPin, Clock, X, AlertCircle, RefreshCw, Filter, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

const ManageBookingsPage = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteLoading, setDeleteLoading] = useState(null)
  const [filters, setFilters] = useState({
    status: 'all',
    customerId: '',
    search: ''
  })
  const [filteredBookings, setFilteredBookings] = useState([])

  useEffect(() => {
    fetchBookings()
  }, [])

  useEffect(() => {
    filterBookings()
  }, [bookings, filters])

  const fetchBookings = async () => {
    try {
      const response = await api.get('/bookings')
      setBookings(response.data.bookings || [])
    } catch (error) {
      console.error('Error fetching bookings:', error)
      toast.error('Failed to load bookings')
    } finally {
      setLoading(false)
    }
  }

  const filterBookings = () => {
    let filtered = [...bookings]

    // Filter by status
    if (filters.status !== 'all') {
      filtered = filtered.filter(booking => booking.status === filters.status)
    }

    // Filter by customer ID
    if (filters.customerId.trim()) {
      filtered = filtered.filter(booking => 
        booking.customerId.toLowerCase().includes(filters.customerId.toLowerCase())
      )
    }

    // Filter by search (vehicle name, pincodes)
    if (filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase()
      filtered = filtered.filter(booking =>
        booking.vehicleName.toLowerCase().includes(searchTerm) ||
        booking.fromPincode.includes(searchTerm) ||
        booking.toPincode.includes(searchTerm)
      )
    }

    setFilteredBookings(filtered)
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleCancelBooking = async (bookingId) => {
    if (!confirm('Are you sure you want to cancel this booking?')) {
      return
    }

    setDeleteLoading(bookingId)

    try {
      await api.delete(`/bookings/${bookingId}`)
      toast.success('Booking cancelled successfully')
      
      // Update the booking status locally
      setBookings(prev => 
        prev.map(booking => 
          booking.id === bookingId 
            ? { ...booking, status: 'cancelled' }
            : booking
        )
      )
      
    } catch (error) {
      console.error('Error cancelling booking:', error)
      toast.error(error.response?.data?.message || 'Failed to cancel booking')
    } finally {
      setDeleteLoading(null)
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-success-100 text-success-700 border-success-200'
      case 'in-progress':
        return 'bg-warning-100 text-warning-700 border-warning-200'
      case 'completed':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'cancelled':
        return 'bg-error-100 text-error-700 border-error-200'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <Calendar className="h-4 w-4" />
      case 'in-progress':
        return <Truck className="h-4 w-4" />
      case 'completed':
        return <Calendar className="h-4 w-4" />
      case 'cancelled':
        return <X className="h-4 w-4" />
      default:
        return <Calendar className="h-4 w-4" />
    }
  }

  const bookingStats = {
    total: bookings.length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    inProgress: bookings.filter(b => b.status === 'in-progress').length,
    completed: bookings.filter(b => b.status === 'completed').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-4">
          <div className="loading-spinner w-8 h-8 mx-auto"></div>
          <p className="text-gray-600">Loading bookings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-warning-100 rounded-full flex items-center justify-center mx-auto">
          <Calendar className="h-8 w-8 text-warning-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Manage Bookings</h1>
        <p className="text-gray-600">
          View, filter, and manage all vehicle bookings
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{bookingStats.total}</div>
          <div className="text-sm text-gray-600">Total</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-success-600">{bookingStats.confirmed}</div>
          <div className="text-sm text-gray-600">Confirmed</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-warning-600">{bookingStats.inProgress}</div>
          <div className="text-sm text-gray-600">In Progress</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{bookingStats.completed}</div>
          <div className="text-sm text-gray-600">Completed</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-error-600">{bookingStats.cancelled}</div>
          <div className="text-sm text-gray-600">Cancelled</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filters</span>
          </h2>
          <button
            onClick={fetchBookings}
            disabled={loading}
            className="btn btn-secondary flex items-center space-x-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Status Filter */}
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="form-input"
            >
              <option value="all">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Customer ID Filter */}
          <div className="form-group">
            <label className="form-label">Customer ID</label>
            <input
              type="text"
              value={filters.customerId}
              onChange={(e) => handleFilterChange('customerId', e.target.value)}
              placeholder="Filter by customer ID"
              className="form-input"
            />
          </div>

          {/* Search Filter */}
          <div className="form-group">
            <label className="form-label">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search vehicle, pincodes..."
                className="form-input pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {bookings.length === 0 ? 'No bookings found' : 'No bookings match your filters'}
          </h3>
          <p className="text-gray-600">
            {bookings.length === 0 
              ? 'Start by creating your first vehicle booking.' 
              : 'Try adjusting your filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Bookings ({filteredBookings.length})
            </h2>
          </div>

          <div className="grid gap-6">
            {filteredBookings.map((booking) => (
              <div key={booking.id} className="card p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                        <Truck className="h-6 w-6 text-primary-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{booking.vehicleName}</h3>
                        <div className="text-sm text-gray-600">
                          Booking ID: {booking.id}
                        </div>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-sm font-medium border flex items-center space-x-1 ${getStatusColor(booking.status)}`}>
                        {getStatusIcon(booking.status)}
                        <span className="capitalize">{booking.status}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <MapPin className="h-4 w-4" />
                          <span>Route</span>
                        </div>
                        <div className="font-medium text-gray-900">
                          {booking.fromPincode} → {booking.toPincode}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Clock className="h-4 w-4" />
                          <span>Start Time</span>
                        </div>
                        <div className="font-medium text-gray-900">
                          {formatDateTime(booking.startTime)}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Clock className="h-4 w-4" />
                          <span>Duration</span>
                        </div>
                        <div className="font-medium text-gray-900">
                          {booking.estimatedRideDurationHours} hours
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <span>Customer</span>
                        </div>
                        <div className="font-medium text-gray-900 text-xs">
                          {booking.customerId}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="text-gray-600">End Time: {formatDateTime(booking.endTime)}</div>
                          <div className="text-gray-600">Created: {formatDateTime(booking.createdAt)}</div>
                        </div>
                        {booking.canBeCancelled && (
                          <div className="text-xs text-success-600 bg-success-50 px-2 py-1 rounded">
                            Can be cancelled
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {booking.canBeCancelled && (
                    <div className="ml-6">
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={deleteLoading === booking.id}
                        className="btn btn-danger flex items-center space-x-2"
                      >
                        {deleteLoading === booking.id ? (
                          <>
                            <div className="loading-spinner w-4 h-4"></div>
                            <span>Cancelling...</span>
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4" />
                            <span>Cancel</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageBookingsPage