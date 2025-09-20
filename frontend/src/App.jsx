import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import AddVehiclePage from './pages/AddVehiclePage'
import SearchBookPage from './pages/SearchBookPage'
import ManageBookingsPage from './pages/ManageBookingsPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/add-vehicle" element={<AddVehiclePage />} />
        <Route path="/search-book" element={<SearchBookPage />} />
        <Route path="/manage-bookings" element={<ManageBookingsPage />} />
      </Routes>
    </Layout>
  )
}

export default App