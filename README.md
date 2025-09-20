# FleetLink - Logistics Vehicle Booking System

## Overview
FleetLink is a full-stack logistics vehicle booking platform that allows B2B clients to manage and book vehicles based on capacity, route, and time requirements.

## Tech Stack
- **Frontend**: React.js
- **Backend**: Node.js with Express
- **Database**: MongoDB
- **Testing**: Jest
- **Containerization**: Docker & Docker Compose

## Project Structure
```
fullstack-project/
├── frontend/          # React application
├── backend/           # Node.js API server
├── docker-compose.yml # Docker orchestration
└── README.md
```

## Prerequisites
- Docker and Docker Compose
- MongoDB Compass (optional, for database visualization)
- Node.js 18+ (if running without Docker)

## Quick Start with Docker

1. **Start all services:**
```bash
docker-compose up --build
```

2. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- MongoDB: mongodb://localhost:27017/fleetlink

## MongoDB Database Setup

### Using MongoDB Compass:
1. Open MongoDB Compass
2. Connect to: `mongodb://localhost:27017`
3. Create database: `fleetlink`
4. Collections will be created automatically: `vehicles`, `bookings`

### Using MongoDB Shell:
```bash
# Connect to MongoDB container
docker exec -it fleetlink-mongodb mongosh

# Switch to database
use fleetlink

# Collections will be created automatically when first documents are inserted
```

## API Endpoints

### Vehicles
- `POST /api/vehicles` - Add new vehicle
- `GET /api/vehicles/available` - Search available vehicles

### Bookings
- `POST /api/bookings` - Create booking

## Running Tests
```bash
# In backend directory
cd backend
npm test
```

## Core Features
- Vehicle fleet management
- Availability checking with time overlap detection
- Real-time booking system with conflict prevention
- Responsive web interface
- Comprehensive testing suite

## Development
- Frontend runs on port 3000
- Backend runs on port 5000
- MongoDB runs on port 27017