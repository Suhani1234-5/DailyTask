const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware: Request ID
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Middleware: Logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${req.id}] ${req.method} ${req.path}`);
  console.log(`[${timestamp}] [${req.id}] Query: ${JSON.stringify(req.query)}`);
  console.log(`[${timestamp}] [${req.id}] Body: ${JSON.stringify(req.body)}`);
  
  // Log response
  const originalSend = res.send;
  res.send = function(data) {
    console.log(`[${timestamp}] [${req.id}] Status: ${res.statusCode}`);
    return originalSend.call(this, data);
  };
  
  next();
});

// Middleware: JSON parsing
app.use(express.json());

// In-memory data storage
const routes = [
  { id: 1, name: 'Red Line', type: 'metro', stations: ['Central', 'North', 'South', 'East'], status: 'operational' },
  { id: 2, name: 'Blue Line', type: 'metro', stations: ['West', 'Central', 'Airport'], status: 'operational' },
  { id: 3, name: 'Bus 101', type: 'bus', stations: ['Downtown', 'Mall', 'University'], status: 'delayed' },
  { id: 4, name: 'Bus 202', type: 'bus', stations: ['Hospital', 'Park', 'School'], status: 'operational' }
];

const disruptions = [
  { id: 1, routeId: 3, type: 'delay', severity: 'medium', message: 'Traffic congestion on Downtown route', startTime: '2024-01-15T08:00:00Z', estimatedEnd: '2024-01-15T10:00:00Z' },
  { id: 2, routeId: 1, type: 'maintenance', severity: 'low', message: 'Scheduled maintenance at North station', startTime: '2024-01-15T22:00:00Z', estimatedEnd: '2024-01-16T06:00:00Z' }
];

// Validation middleware helper
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
};

// Route: Search routes
app.get('/api/routes/search', [
  query('origin').notEmpty().withMessage('Origin station is required'),
  query('destination').notEmpty().withMessage('Destination station is required'),
  query('type').optional().isIn(['metro', 'bus', 'any']).withMessage('Type must be metro, bus, or any'),
  query('maxTransfers').optional().isInt({ min: 0, max: 5 }).withMessage('Max transfers must be between 0 and 5')
], validate, (req, res) => {
  const { origin, destination, type = 'any', maxTransfers = 5 } = req.query;

  // Filter routes based on search criteria
  let filteredRoutes = routes.filter(route => {
    if (type !== 'any' && route.type !== type) return false;
    if (route.stations.includes(origin) && route.stations.includes(destination)) return true;
    return false;
  });

  // Calculate transfers (simplified logic)
  const results = filteredRoutes.map(route => {
    const originIndex = route.stations.indexOf(origin);
    const destIndex = route.stations.indexOf(destination);
    const transfers = Math.abs(destIndex - originIndex) - 1;
    
    return {
      routeId: route.id,
      routeName: route.name,
      type: route.type,
      status: route.status,
      transfers: transfers <= maxTransfers ? transfers : -1,
      duration: Math.abs(destIndex - originIndex) * 5, // 5 min per station
      valid: transfers <= maxTransfers
    };
  }).filter(r => r.valid);

  res.json({
    success: true,
    data: {
      query: { origin, destination, type, maxTransfers },
      results: results.length > 0 ? results : null,
      message: results.length === 0 ? 'No routes found matching your criteria' : null
    }
  });
});

// Route: Get service disruptions
app.get('/api/disruptions', [
  query('routeId').optional().isInt().withMessage('Route ID must be an integer'),
  query('severity').optional().isIn(['low', 'medium', 'high']).withMessage('Severity must be low, medium, or high'),
  query('active').optional().isBoolean().withMessage('Active must be a boolean')
], validate, (req, res) => {
  const { routeId, severity, active } = req.query;

  let filteredDisruptions = disruptions;

  if (routeId) {
    filteredDisruptions = filteredDisruptions.filter(d => d.routeId === parseInt(routeId));
  }

  if (severity) {
    filteredDisruptions = filteredDisruptions.filter(d => d.severity === severity);
  }

  if (active !== undefined) {
    const isActive = active === 'true';
    const now = new Date();
    filteredDisruptions = filteredDisruptions.filter(d => {
      const start = new Date(d.startTime);
      const end = new Date(d.estimatedEnd);
      return isActive ? (now >= start && now <= end) : (now < start || now > end);
    });
  }

  res.json({
    success: true,
    data: {
      count: filteredDisruptions.length,
      disruptions: filteredDisruptions
    }
  });
});

// Route: Report a disruption
app.post('/api/disruptions', [
  body('routeId').isInt({ min: 1 }).withMessage('Route ID must be a positive integer'),
  body('type').isIn(['delay', 'cancellation', 'maintenance', 'accident']).withMessage('Type must be delay, cancellation, maintenance, or accident'),
  body('severity').isIn(['low', 'medium', 'high']).withMessage('Severity must be low, medium, or high'),
  body('message').isLength({ min: 10, max: 500 }).withMessage('Message must be between 10 and 500 characters'),
  body('startTime').isISO8601().withMessage('Start time must be a valid ISO 8601 date'),
  body('estimatedEnd').optional().isISO8601().withMessage('Estimated end time must be a valid ISO 8601 date')
], validate, (req, res) => {
  const newDisruption = {
    id: disruptions.length + 1,
    ...req.body,
    routeId: parseInt(req.body.routeId)
  };
  disruptions.push(newDisruption);

  res.status(201).json({
    success: true,
    data: newDisruption,
    message: 'Disruption reported successfully'
  });
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error(`[${req.id}] Error:`, err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      requestId: req.id,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: 'Route not found',
      requestId: req.id,
      path: req.path
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET  /api/routes/search?origin=X&destination Y&type=metro&maxTransfers=2');
  console.log('  GET  /api/disruptions?routeId=1&severity=medium&active=true');
  console.log('  POST /api/disruptions');
});
