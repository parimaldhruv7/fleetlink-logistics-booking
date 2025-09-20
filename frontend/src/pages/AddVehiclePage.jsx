import React, { useState } from 'react'
import { Truck, Plus, AlertCircle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

const AddVehiclePage = () => {
  const [formData, setFormData] = useState({
    name: '',
    capacityKg: '',
    tyres: ''
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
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

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Vehicle name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Vehicle name must be at least 2 characters long'
    }

    if (!formData.capacityKg) {
      newErrors.capacityKg = 'Capacity is required'
    } else if (parseInt(formData.capacityKg) < 1) {
      newErrors.capacityKg = 'Capacity must be at least 1 KG'
    } else if (parseInt(formData.capacityKg) > 50000) {
      newErrors.capacityKg = 'Capacity cannot exceed 50,000 KG'
    }

    if (!formData.tyres) {
      newErrors.tyres = 'Number of tyres is required'
    } else if (parseInt(formData.tyres) < 2) {
      newErrors.tyres = 'Vehicle must have at least 2 tyres'
    } else if (parseInt(formData.tyres) > 20) {
      newErrors.tyres = 'Vehicle cannot have more than 20 tyres'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      toast.error('Please fix the form errors before submitting')
      return
    }

    setLoading(true)

    try {
      const vehicleData = {
        name: formData.name.trim(),
        capacityKg: parseInt(formData.capacityKg),
        tyres: parseInt(formData.tyres)
      }

      const response = await api.post('/vehicles', vehicleData)
      
      toast.success('Vehicle added successfully!')
      
      // Reset form
      setFormData({
        name: '',
        capacityKg: '',
        tyres: ''
      })

      console.log('Vehicle created:', response.data.vehicle)

    } catch (error) {
      console.error('Error creating vehicle:', error)
      
      if (error.response?.data?.details) {
        // Handle validation errors from backend
        const backendErrors = {}
        error.response.data.details.forEach(detail => {
          if (detail.includes('name')) backendErrors.name = detail
          if (detail.includes('capacityKg')) backendErrors.capacityKg = detail
          if (detail.includes('tyres')) backendErrors.tyres = detail
        })
        setErrors(backendErrors)
      }
      
      toast.error(error.response?.data?.message || 'Failed to add vehicle')
    } finally {
      setLoading(false)
    }
  }

  const vehicleTypes = [
    { name: 'Small Van', capacity: 1000, tyres: 4 },
    { name: 'Medium Truck', capacity: 5000, tyres: 6 },
    { name: 'Large Truck', capacity: 15000, tyres: 10 },
    { name: 'Heavy Truck', capacity: 25000, tyres: 18 }
  ]

  const handleQuickFill = (vehicle) => {
    setFormData({
      name: vehicle.name,
      capacityKg: vehicle.capacity.toString(),
      tyres: vehicle.tyres.toString()
    })
    setErrors({})
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto">
          <Plus className="h-8 w-8 text-primary-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Add New Vehicle</h1>
        <p className="text-gray-600">
          Register a new vehicle in your fleet with capacity and specifications
        </p>
      </div>

      {/* Quick Fill Options */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Fill Templates</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {vehicleTypes.map((vehicle, index) => (
            <button
              key={index}
              onClick={() => handleQuickFill(vehicle)}
              className="p-3 text-left border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors duration-200"
            >
              <div className="font-medium text-gray-900">{vehicle.name}</div>
              <div className="text-sm text-gray-600">
                {vehicle.capacity.toLocaleString()} KG • {vehicle.tyres} tyres
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Add Vehicle Form */}
      <div className="card p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Vehicle Name */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Vehicle Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`form-input ${errors.name ? 'border-error-500 focus:ring-error-500 focus:border-error-500' : ''}`}
              placeholder="Enter vehicle name (e.g., Truck #001)"
              maxLength={100}
            />
            {errors.name && (
              <div className="form-error flex items-center space-x-1">
                <AlertCircle className="h-4 w-4" />
                <span>{errors.name}</span>
              </div>
            )}
          </div>

          {/* Capacity */}
          <div className="form-group">
            <label htmlFor="capacityKg" className="form-label">
              Capacity (KG) *
            </label>
            <input
              type="number"
              id="capacityKg"
              name="capacityKg"
              value={formData.capacityKg}
              onChange={handleInputChange}
              className={`form-input ${errors.capacityKg ? 'border-error-500 focus:ring-error-500 focus:border-error-500' : ''}`}
              placeholder="Enter capacity in kilograms"
              min="1"
              max="50000"
            />
            {errors.capacityKg && (
              <div className="form-error flex items-center space-x-1">
                <AlertCircle className="h-4 w-4" />
                <span>{errors.capacityKg}</span>
              </div>
            )}
            <p className="text-sm text-gray-500">Maximum capacity: 50,000 KG</p>
          </div>

          {/* Number of Tyres */}
          <div className="form-group">
            <label htmlFor="tyres" className="form-label">
              Number of Tyres *
            </label>
            <input
              type="number"
              id="tyres"
              name="tyres"
              value={formData.tyres}
              onChange={handleInputChange}
              className={`form-input ${errors.tyres ? 'border-error-500 focus:ring-error-500 focus:border-error-500' : ''}`}
              placeholder="Enter number of tyres"
              min="2"
              max="20"
            />
            {errors.tyres && (
              <div className="form-error flex items-center space-x-1">
                <AlertCircle className="h-4 w-4" />
                <span>{errors.tyres}</span>
              </div>
            )}
            <p className="text-sm text-gray-500">Range: 2-20 tyres</p>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary flex-1 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="loading-spinner w-4 h-4"></div>
                  <span>Adding Vehicle...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Add Vehicle</span>
                </>
              )}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setFormData({ name: '', capacityKg: '', tyres: '' })
                setErrors({})
              }}
              disabled={loading}
              className="btn btn-secondary"
            >
              Clear Form
            </button>
          </div>
        </form>

        {/* Form Info */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">Form Guidelines:</p>
              <ul className="mt-1 space-y-1 text-blue-700">
                <li>• Vehicle name should be unique and descriptive</li>
                <li>• Capacity is used for availability matching</li>
                <li>• Tyre count helps with vehicle categorization</li>
                <li>• All fields are required and validated</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AddVehiclePage