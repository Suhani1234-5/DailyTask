require('dotenv').config();
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ===== IN-MEMORY DATABASE (Use real DB in production) =====
const users = [
  {
    id: 1,
    username: 'admin',
    passwordHash: null, // Will be set on startup
    role: 'admin',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    username: 'monitor',
    passwordHash: null, // Will be set on startup
    role: 'viewer',
    createdAt: new Date().toISOString()
  }
];

const apiMetrics = [
  {
    id: 1,
    name: 'User Service API',
    endpoint: '/api/users',
    ownerId: 1, // admin owns this
    latency: 45,
    errorRate: 0.02,
    alertThreshold: { latency: 100, errorRate: 0.05 },
    lastChecked: new Date().toISOString()
  },
  {
    id: 2,
    name: 'Payment Gateway',
    endpoint: '/api/payments',
    ownerId: 1, // admin owns this
    latency: 120,
    errorRate: 0.08,
    alertThreshold: { latency: 200, errorRate: 0.1 },
    lastChecked: new Date().toISOString()
  },
  {
    id: 3,
    name: 'Notification Service',
    endpoint: '/api/notifications',
    ownerId: 2, // monitor owns this
    latency: 30,
    errorRate: 0.01,
    alertThreshold: { latency: 50, errorRate: 0.03 },
    lastChecked: new Date().toISOString()
  }
];

// ===== PASSWORD HASHING ON STARTUP =====
async function initializePasswords() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const monitorPassword = await bcrypt.hash('monitor123', 10);

  users[0].passwordHash = adminPassword;
  users[1].passwordHash = monitorPassword;

  console.log('✓ Passwords initialized with bcrypt hashing');
}

// ===== AUTH MIDDLEWARE =====

// Verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Check user role
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: req.user.role
      });
    }

    next();
  };
}

// Check resource ownership (user can only access their own resources)
function checkOwnership(resourceType) {
  return (req, res, next) => {
    const resourceId = parseInt(req.params.id);
    const userId = req.user.id;

    let resource;
    let ownerId;

    if (resourceType === 'metric') {
      resource = apiMetrics.find(m => m.id === resourceId);
      if (!resource) {
        return res.status(404).json({ error: 'Resource not found' });
      }
      ownerId = resource.ownerId;
    }

    // Admin can access everything
    if (req.user.role === 'admin') {
      req.resource = resource;
      return next();
    }

    // Non-admin users can only access their own resources
    if (ownerId !== userId) {
      return res.status(403).json({
        error: 'Access denied - you do not own this resource',
        required: ownerId,
        current: userId
      });
    }

    req.resource = resource;
    next();
  };
}

// ===== AUTH ROUTES =====

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = users.find(u => u.username === username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password hash
    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token (15 minutes expiry)
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    // Generate refresh token (7 days expiry)
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      },
      expiresIn: 15 * 60 // 15 minutes in seconds
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Refresh token
app.post('/api/auth/refresh', (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }

  jwt.verify(refreshToken, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid refresh token' });
    }

    // Generate new access token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    res.json({
      token,
      expiresIn: 15 * 60
    });
  });
});

// ===== PROTECTED ROUTES =====

// Get all API metrics (authenticated users only)
app.get('/api/metrics', authenticateToken, (req, res) => {
  // Non-admin users only see their own metrics
  if (req.user.role !== 'admin') {
    const userMetrics = apiMetrics.filter(m => m.ownerId === req.user.id);
    return res.json(userMetrics);
  }

  // Admin sees all metrics
  res.json(apiMetrics);
});

// Get single metric (with ownership check)
app.get('/api/metrics/:id', authenticateToken, checkOwnership('metric'), (req, res) => {
  res.json(req.resource);
});

// Create metric (admin only)
app.post('/api/metrics', authenticateToken, requireRole('admin'), (req, res) => {
  const { name, endpoint, latency, errorRate, alertThreshold } = req.body;

  if (!name || !endpoint) {
    return res.status(400).json({ error: 'Name and endpoint required' });
  }

  const newMetric = {
    id: apiMetrics.length + 1,
    name,
    endpoint,
    ownerId: req.user.id,
    latency: latency || 0,
    errorRate: errorRate || 0,
    alertThreshold: alertThreshold || { latency: 100, errorRate: 0.05 },
    lastChecked: new Date().toISOString()
  };

  apiMetrics.push(newMetric);
  res.status(201).json(newMetric);
});

// Update metric (owner or admin)
app.put('/api/metrics/:id', authenticateToken, checkOwnership('metric'), (req, res) => {
  const { name, endpoint, latency, errorRate, alertThreshold } = req.body;

  const index = apiMetrics.findIndex(m => m.id === req.resource.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Metric not found' });
  }

  apiMetrics[index] = {
    ...apiMetrics[index],
    name: name || apiMetrics[index].name,
    endpoint: endpoint || apiMetrics[index].endpoint,
    latency: latency !== undefined ? latency : apiMetrics[index].latency,
    errorRate: errorRate !== undefined ? errorRate : apiMetrics[index].errorRate,
    alertThreshold: alertThreshold || apiMetrics[index].alertThreshold,
    lastChecked: new Date().toISOString()
  };

  res.json(apiMetrics[index]);
});

// Delete metric (owner or admin)
app.delete('/api/metrics/:id', authenticateToken, checkOwnership('metric'), (req, res) => {
  const index = apiMetrics.findIndex(m => m.id === req.resource.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Metric not found' });
  }

  apiMetrics.splice(index, 1);
  res.json({ message: 'Metric deleted successfully' });
});

// Get dashboard summary (authenticated)
app.get('/api/dashboard/summary', authenticateToken, (req, res) => {
  const userMetrics = req.user.role === 'admin'
    ? apiMetrics
    : apiMetrics.filter(m => m.ownerId === req.user.id);

  const avgLatency = userMetrics.reduce((sum, m) => sum + m.latency, 0) / userMetrics.length;
  const avgErrorRate = userMetrics.reduce((sum, m) => sum + m.errorRate, 0) / userMetrics.length;
  const alertCount = userMetrics.filter(m =>
    m.latency > m.alertThreshold.latency || m.errorRate > m.alertThreshold.errorRate
  ).length;

  res.json({
    totalMetrics: userMetrics.length,
    avgLatency: Math.round(avgLatency),
    avgErrorRate: Math.round(avgErrorRate * 100) / 100,
    activeAlerts: alertCount,
    lastUpdated: new Date().toISOString()
  });
});

// Health check (public)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ===== START SERVER =====
initializePasswords().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 API Monitoring Dashboard Server`);
    console.log(`📡 Running on http://localhost:${PORT}`);
    console.log(`\n👤 Test Users:`);
    console.log(`   Admin: username=admin, password=admin123`);
    console.log(`   Viewer: username=monitor, password=monitor123`);
    console.log(`\n🔐 JWT Configuration:`);
    console.log(`   Token expiry: ${process.env.JWT_EXPIRES_IN || '15m'}`);
    console.log(`   Refresh token expiry: ${process.env.JWT_REFRESH_EXPIRES_IN || '7d'}`);
    console.log(`\n⚠️  IMPORTANT: Never commit .env file with real secrets!\n`);
  });
});

module.exports = app;
