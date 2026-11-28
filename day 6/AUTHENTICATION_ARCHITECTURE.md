# JWT Authentication & Authorization - API Monitoring Dashboard

## Overview
Complete JWT-based authentication system for an API monitoring dashboard with role-based access control (RBAC) and resource ownership checks.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT                                  │
│  ┌──────────────┐                                               │
│  │  Login Form  │ ───► POST /api/auth/login                     │
│  └──────────────┘                                               │
│         │                                                       │
│         ▼                                                       │
│  ┌──────────────┐                                               │
│  │  JWT Token    │ ───► Bearer Authorization Header              │
│  │  (15m expiry)│                                               │
│  └──────────────┘                                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SERVER MIDDLEWARE                          │
│                                                                 │
│  1. authenticateToken                                            │
│     └─ Extracts Bearer token from Authorization header          │
│     └─ Verifies JWT signature with JWT_SECRET                   │
│     └─ Checks token expiry                                       │
│     └─ Attaches user payload to req.user                        │
│                                                                 │
│  2. requireRole('admin', 'viewer')                              │
│     └─ Checks if req.user.role is in allowed roles              │
│     └─ Returns 403 if unauthorized                              │
│                                                                 │
│  3. checkOwnership('metric')                                    │
│     └─ Compares resource.ownerId with req.user.id               │
│     └─ Admin bypass: role === 'admin' allows all                │
│     └─ Non-admin: strict ownership match required               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      PROTECTED ROUTES                            │
│                                                                 │
│  GET  /api/metrics          ──► authenticateToken                │
│                              ──► Filter by ownership (non-admin) │
│                                                                 │
│  GET  /api/metrics/:id      ──► authenticateToken                │
│                              ──► checkOwnership('metric')       │
│                                                                 │
│  POST /api/metrics          ──► authenticateToken                │
│                              ──► requireRole('admin')            │
│                                                                 │
│  PUT  /api/metrics/:id      ──► authenticateToken                │
│                              ──► checkOwnership('metric')       │
│                                                                 │
│  DELETE /api/metrics/:id    ──► authenticateToken                │
│                              ──► checkOwnership('metric')       │
└─────────────────────────────────────────────────────────────────┘
```

## Token Flow Diagram

```
LOGIN FLOW:
┌─────────┐                    ┌─────────┐
│ Client  │                    │ Server  │
└────┬────┘                    └────┬────┘
     │                               │
     │ POST /api/auth/login          │
     │ {username, password}          │
     ├──────────────────────────────►│
     │                               │
     │                               │ bcrypt.compare(password, hash)
     │                               │
     │                               │ Generate JWT (15m expiry)
     │                               │ Generate Refresh Token (7d)
     │                               │
     │◄──────────────────────────────┤
     │ {token, refreshToken, user}   │
     │                               │
     │ Store token in memory/storage  │
     │                               │

PROTECTED REQUEST FLOW:
┌─────────┐                    ┌─────────┐
│ Client  │                    │ Server  │
└────┬────┘                    └────┬────┘
     │                               │
     │ GET /api/metrics               │
     │ Authorization: Bearer <token>  │
     ├──────────────────────────────►│
     │                               │
     │                               │ jwt.verify(token, secret)
     │                               │
     │                               │ Check expiry
     │                               │
     │                               │ Check role/ownership
     │                               │
     │◄──────────────────────────────┤
     │ {metrics data}                 │
     │                               │

TOKEN REFRESH FLOW:
┌─────────┐                    ┌─────────┐
│ Client  │                    │ Server  │
└────┬────┘                    └────┬────┘
     │                               │
     │ POST /api/auth/refresh        │
     │ {refreshToken}                │
     ├──────────────────────────────►│
     │                               │
     │                               │ jwt.verify(refreshToken, secret)
     │                               │
     │                               │ Generate new access token
     │                               │
     │◄──────────────────────────────┤
     │ {token, expiresIn}             │
     │                               │
```

## API Endpoints

### Authentication Routes

#### POST /api/auth/login
Login with username and password.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin"
  },
  "expiresIn": 900
}
```

#### POST /api/auth/refresh
Refresh access token using refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900
}
```

### Protected Routes

#### GET /api/metrics
Get all API metrics (filtered by ownership for non-admin).

**Headers:**
```
Authorization: Bearer <token>
```

**Response (Admin):**
```json
[
  {
    "id": 1,
    "name": "User Service API",
    "endpoint": "/api/users",
    "ownerId": 1,
    "latency": 45,
    "errorRate": 0.02,
    "alertThreshold": { "latency": 100, "errorRate": 0.05 },
    "lastChecked": "2024-11-28T..."
  }
]
```

**Response (Viewer):**
```json
[
  {
    "id": 3,
    "name": "Notification Service",
    "endpoint": "/api/notifications",
    "ownerId": 2,
    "latency": 30,
    "errorRate": 0.01,
    "alertThreshold": { "latency": 50, "errorRate": 0.03 },
    "lastChecked": "2024-11-28T..."
  }
]
```

#### GET /api/metrics/:id
Get single metric (ownership check).

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "id": 1,
  "name": "User Service API",
  "endpoint": "/api/users",
  "ownerId": 1,
  "latency": 45,
  "errorRate": 0.02,
  "alertThreshold": { "latency": 100, "errorRate": 0.05 },
  "lastChecked": "2024-11-28T..."
}
```

**Error Response (403 - Not owner):**
```json
{
  "error": "Access denied - you do not own this resource",
  "required": 1,
  "current": 2
}
```

#### POST /api/metrics
Create new metric (admin only).

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "name": "New API Service",
  "endpoint": "/api/new-service",
  "latency": 50,
  "errorRate": 0.01,
  "alertThreshold": { "latency": 100, "errorRate": 0.05 }
}
```

**Response (201):**
```json
{
  "id": 4,
  "name": "New API Service",
  "endpoint": "/api/new-service",
  "ownerId": 1,
  "latency": 50,
  "errorRate": 0.01,
  "alertThreshold": { "latency": 100, "errorRate": 0.05 },
  "lastChecked": "2024-11-28T..."
}
```

**Error Response (403 - Not admin):**
```json
{
  "error": "Insufficient permissions",
  "required": ["admin"],
  "current": "viewer"
}
```

#### PUT /api/metrics/:id
Update metric (owner or admin).

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "latency": 60,
  "errorRate": 0.015
}
```

#### DELETE /api/metrics/:id
Delete metric (owner or admin).

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Metric deleted successfully"
}
```

#### GET /api/dashboard/summary
Get dashboard summary (authenticated).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "totalMetrics": 3,
  "avgLatency": 65,
  "avgErrorRate": 0.04,
  "activeAlerts": 1,
  "lastUpdated": "2024-11-28T..."
}
```

## Security Features

### 1. Password Hashing
- Uses `bcryptjs` with salt rounds of 10
- Passwords are never stored in plain text
- Hash verification on login

### 2. JWT Token Expiry
- Access token: 15 minutes (configurable via `JWT_EXPIRES_IN`)
- Refresh token: 7 days (configurable via `JWT_REFRESH_EXPIRES_IN`)
- Automatic token rejection after expiry

### 3. Protected Routes
- All API routes except `/health` require authentication
- JWT verification on every protected request
- Role-based access control (RBAC)

### 4. Role-Based Access Control (RBAC)
- **admin**: Full access to all resources and operations
- **viewer**: Read-only access to own resources only

### 5. Resource Ownership
- Non-admin users can only access resources they own
- Admins bypass ownership checks
- Prevents unauthorized data access

### 6. No Secrets in Code
- JWT secret stored in `.env` file
- `.env` listed in `.gitignore`
- `.env.example` provided as template

## Threat Analysis

### Threat 1: Brute Force Attacks
**Risk**: Attackers attempt multiple username/password combinations.

**Mitigation**:
- Implement rate limiting on `/api/auth/login`
- Add account lockout after failed attempts
- Use strong password policies
- Consider CAPTCHA for repeated failures

**Status**: ⚠️ Not implemented (should be added in production)

### Threat 2: Token Theft via XSS
**Risk**: Malicious JavaScript steals JWT from localStorage/cookies.

**Mitigation**:
- Store tokens in httpOnly, secure, sameSite cookies
- Implement Content Security Policy (CSP)
- Sanitize all user inputs
- Use short token expiry (15m) to limit damage window

**Status**: ⚠️ Currently uses token-based auth (client storage). Cookie-based recommended for production.

### Threat 3: Token Replay Attacks
**Risk**: Attacker reuses captured token before expiry.

**Mitigation**:
- Implement token blacklisting on logout
- Use short token expiry (15m implemented)
- Add token rotation on refresh
- Consider jti (JWT ID) claims for unique tokens

**Status**: ⚠️ Partially mitigated with short expiry, blacklisting not implemented

### Threat 4: Man-in-the-Middle (MITM)
**Risk**: Attacker intercepts token during transmission.

**Mitigation**:
- Enforce HTTPS in production
- Use secure cookie flags
- Implement certificate pinning for mobile apps

**Status**: ⚠️ Requires HTTPS in production

### Threat 5: SQL Injection
**Risk**: Attacker injects malicious SQL to access database.

**Mitigation**:
- Use parameterized queries (if using SQL DB)
- Use ORM with built-in escaping
- Validate and sanitize all inputs
- Implement principle of least privilege for DB user

**Status**: ✅ Not applicable (in-memory DB), but would need attention with real DB

### Threat 6: Authorization Bypass
**Risk**: Attacker accesses resources without proper permissions.

**Mitigation**:
- Implement defense in depth (multiple auth checks)
- Validate ownership on every operation
- Never trust client-side permissions
- Audit logs for suspicious access patterns

**Status**: ✅ Implemented with middleware chain

### Threat 7: Weak JWT Secret
**Risk**: Attacker guesses or brute-forces JWT secret.

**Mitigation**:
- Use cryptographically strong secrets (256-bit minimum)
- Rotate secrets regularly
- Store secrets in secure vault (AWS Secrets Manager, etc.)
- Never commit secrets to version control

**Status**: ✅ Environment variable, ⚠️ Requires secure vault in production

### Threat 8: Timing Attacks on Password Compare
**Risk**: Attacker uses timing differences to guess password.

**Mitigation**:
- Use constant-time comparison (bcrypt handles this)
- Never implement custom password comparison

**Status**: ✅ bcrypt handles timing attacks

## Environment Variables

```bash
# .env file (NEVER COMMIT THIS)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
```

## Testing Evidence

Run the authentication test suite:

```bash
node test-auth.js
```

This verifies:
- JWT token generation
- Token verification
- Invalid token rejection
- Token expiry handling
- Role-based access control logic
- Resource ownership check logic

## Production Recommendations

1. **Use a real database** (PostgreSQL, MongoDB) instead of in-memory storage
2. **Implement rate limiting** on authentication endpoints
3. **Use httpOnly, secure cookies** for token storage
4. **Add token blacklisting** for logout functionality
5. **Implement logging and monitoring** for security events
6. **Use environment-specific secrets** from a secure vault
7. **Add CSRF protection** if using cookie-based auth
8. **Implement password reset flow** with email verification
9. **Add multi-factor authentication (MFA)** for sensitive operations
10. **Regular security audits** and penetration testing
