import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Truck, Plus, Search, Calendar, TrendingUp, Users, MapPin } from 'lucide-react'
import api from '../services/api'

const HomePage = () => {
  const [stats, setStats] = useState({
    totalVehicles: 0,
    totalBookings: 0,
    activeBookings: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const [vehiclesRes, bookingsRes] = await Promise.all([
        api.get('/vehicles'),
        api.get('/bookings')
      ])

      const vehicles = vehiclesRes.data.vehicles || []
      const bookings = bookingsRes.data.bookings || []
      const activeBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'in-progress')

      setStats({
        totalVehicles: vehicles.length,
        totalBookings: bookings.length,
        activeBookings: activeBookings.length
      })
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    {
      title: 'Add New Vehicle',
      description: 'Register a new vehicle to your fleet',
      icon: Plus,
      path: '/add-vehicle',
      color: 'bg-primary-500',
      hoverColor: 'hover:bg-primary-600'
    },
    {
      title: 'Search & Book',
      description: 'Find available vehicles for your route',
      icon: Search,
      path: '/search-book',
      color: 'bg-success-500',
      hoverColor: 'hover:bg-success-600'
    },
    {
      title: 'Manage Bookings',
      description: 'View and manage all bookings',
      icon: Calendar,
      path: '/manage-bookings',
      color: 'bg-warning-500',
      hoverColor: 'hover:bg-warning-600'
    }
  ]

  const features = [
    {
      icon: Truck,
      title: 'Fleet Management',
      description: 'Efficiently manage your entire vehicle fleet with detailed tracking and availability monitoring.'
    },
    {
      icon: MapPin,
      title: 'Route Optimization',
      description: 'Smart routing system calculates optimal paths and estimated delivery times based on pincode data.'
    },
    {
      icon: TrendingUp,
      title: 'Real-time Availability',
      description: 'Live availability checking prevents double bookings and ensures accurate scheduling.'
    },
    {
      icon: Users,
      title: 'B2B Platform',
      description: 'Designed specifically for business clients with comprehensive booking and tracking capabilities.'
    }
  ]

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 animate-fade-in">
          Welcome to <span className="text-primary-600">FleetLink</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed animate-slide-up">
          The comprehensive logistics platform for managing and booking commercial vehicles. 
          Streamline your B2B transportation needs with real-time availability and intelligent routing.
        </p>
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 text-center space-y-2">
          <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Truck className="h-6 w-6 text-primary-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {loading ? (
              <div className="skeleton h-8 w-12 mx-auto"></div>
            ) : (
              stats.totalVehicles
            )}
          </div>
          <p className="text-sm text-gray-600">Total Vehicles</p>
        </div>

        <div className="card p-6 text-center space-y-2">
          <div className="w-12 h-12 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Calendar className="h-6 w-6 text-success-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {loading ? (
              <div className="skeleton h-8 w-12 mx-auto"></div>
            ) : (
              stats.totalBookings
            )}
          </div>
          <p className="text-sm text-gray-600">Total Bookings</p>
        </div>

        <div className="card p-6 text-center space-y-2">
          <div className="w-12 h-12 bg-warning-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <TrendingUp className="h-6 w-6 text-warning-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {loading ? (
              <div className="skeleton h-8 w-12 mx-auto"></div>
            ) : (
              stats.activeBookings
            )}
          </div>
          <p className="text-sm text-gray-600">Active Bookings</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 text-center">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.path}
              className="card p-6 hover:scale-105 transition-all duration-200 group"
            >
              <div className="space-y-4">
                <div className={`w-12 h-12 ${action.color} ${action.hoverColor} rounded-lg flex items-center justify-center transition-colors duration-200`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 group-hover:text-primary-600 transition-colors duration-200">
                    {action.title}
                  </h3>
                  <p className="text-gray-600">{action.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Features Section */}
      <div className="space-y-8 pt-12 border-t border-gray-200">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-bold text-gray-900">Platform Features</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Comprehensive tools designed to streamline your logistics operations and improve efficiency
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center mx-auto">
                <feature.icon className="h-8 w-8 text-white" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-900">{feature.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technology Stack */}
      <div className="card p-8 bg-gradient-to-r from-gray-900 to-gray-800 text-white">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Built with Modern Technology</h2>
          <div className="flex flex-wrap justify-center items-center gap-6 text-sm">
            <div className="bg-white/10 px-3 py-1 rounded-full">React.js Frontend</div>
            <div className="bg-white/10 px-3 py-1 rounded-full">Node.js Backend</div>
            <div className="bg-white/10 px-3 py-1 rounded-full">MongoDB Database</div>
            <div className="bg-white/10 px-3 py-1 rounded-full">Docker Containerization</div>
            <div className="bg-white/10 px-3 py-1 rounded-full">RESTful APIs</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HomePage