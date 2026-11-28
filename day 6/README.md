# Day 6: Authentication & Authorization

## Context: API Monitoring Dashboard

Complete JWT-based authentication system for an API monitoring dashboard with role-based access control (RBAC) and resource ownership checks for latency, error rate, and alert threshold management.

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Start server
node server.js
```

Server runs on http://localhost:3000

## Test Users

- **Admin**: username=`admin`, password=`admin123` (full access)
- **Viewer**: username=`monitor`, password=`monitor123` (read-only, own resources only)

## JWT Login Flow

### 1. Password Hashing
- Passwords are hashed using `bcryptjs` with 10 salt rounds
- Hashes are stored, never plain text passwords
- Verification on login using `bcrypt.compare()`

### 2. Token Generation
On successful login, server generates:
- **Access Token**: JWT with 15-minute expiry
- **Refresh Token**: JWT with 7-day expiry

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

### 3. Token Expiry
- Access tokens expire after 15 minutes
- Refresh tokens expire after 7 days
- Expired tokens are automatically rejected

### 4. Protected Routes
All API routes except `/health` require authentication via `Authorization: Bearer <token>` header.

### 5. Role-Based Access Control (RBAC)
- **admin**: Full access to all resources and operations
- **viewer**: Read-only access to own resources only

### 6. Resource Ownership Check
Non-admin users can only access resources where `resource.ownerId === user.id`. Admins bypass this check.

## Verification Evidence

### Test 1: JWT Authentication Logic
```bash
node test-auth.js
```

**Results:**
- ✅ Token generation successful
- ✅ Token verification successful
- ✅ Invalid token correctly rejected
- ✅ Expired token correctly rejected
- ✅ Role-based access control logic working
- ✅ Resource ownership check logic working

### Test 2: API Endpoints (Live Tests)

#### Admin Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```
**Result:** ✅ Returns JWT token and user data

#### Admin Get All Metrics
```bash
curl -X GET http://localhost:3000/api/metrics \
  -H "Authorization: Bearer <admin-token>"
```
**Result:** ✅ Returns all 3 metrics (admin sees everything)

#### Viewer Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"monitor","password":"monitor123"}'
```
**Result:** ✅ Returns JWT token with viewer role

#### Viewer Get All Metrics
```bash
curl -X GET http://localhost:3000/api/metrics \
  -H "Authorization: Bearer <viewer-token>"
```
**Result:** ✅ Returns only 1 metric (viewer's own resource)

#### Viewer Access Non-Owned Resource
```bash
curl -X GET http://localhost:3000/api/metrics/1 \
  -H "Authorization: Bearer <viewer-token>"
```
**Result:** ✅ Returns 403: "Access denied - you do not own this resource"

#### Viewer Attempt Admin Operation
```bash
curl -X POST http://localhost:3000/api/metrics \
  -H "Authorization: Bearer <viewer-token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test API","endpoint":"/api/test"}'
```
**Result:** ✅ Returns 403: "Insufficient permissions"

## Architecture Diagram

See `AUTHENTICATION_ARCHITECTURE.md` for:
- Complete authentication flow diagrams
- API endpoint documentation with examples
- Security threat analysis
- Production recommendations

## Security Features

### ✅ Implemented
1. **Password Hashing**: bcrypt with 10 salt rounds
2. **JWT Token Expiry**: 15m access, 7d refresh tokens
3. **Protected Routes**: Middleware-based authentication
4. **Role-Based Access Control**: Admin/Viewer roles
5. **Resource Ownership**: Non-admins access only own resources
6. **No Secrets in Code**: Environment variables, .gitignore

### ⚠️ Production Additions Needed
1. Rate limiting on auth endpoints
2. httpOnly, secure cookies for token storage
3. Token blacklisting for logout
4. HTTPS enforcement
5. Real database with parameterized queries
6. Security audit logging
7. Multi-factor authentication (MFA)

## Threat Analysis

### Key Threats & Mitigations

1. **Brute Force**: Rate limiting & account lockout (not implemented)
2. **XSS Token Theft**: Use httpOnly cookies (current: client storage)
3. **Token Replay**: Short expiry & blacklisting (partial: expiry only)
4. **MITM**: HTTPS enforcement (requires production setup)
5. **SQL Injection**: ORM/parameterized queries (in-memory DB used)
6. **Authorization Bypass**: Multi-layer middleware (✅ implemented)
7. **Weak JWT Secret**: Environment variables (✅ implemented, needs vault)
8. **Timing Attacks**: bcrypt handles this (✅ implemented)

See `AUTHENTICATION_ARCHITECTURE.md` for detailed threat analysis.

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with username/password
- `POST /api/auth/refresh` - Refresh access token

### Protected Routes
- `GET /api/metrics` - Get all metrics (filtered by ownership)
- `GET /api/metrics/:id` - Get single metric (ownership check)
- `POST /api/metrics` - Create metric (admin only)
- `PUT /api/metrics/:id` - Update metric (owner or admin)
- `DELETE /api/metrics/:id` - Delete metric (owner or admin)
- `GET /api/dashboard/summary` - Dashboard summary (authenticated)

### Public
- `GET /health` - Health check

## Important Security Notes

⚠️ **NEVER COMMIT SECRETS**
- `.env` file is in `.gitignore`
- Use `.env.example` as template
- In production, use AWS Secrets Manager, HashiCorp Vault, or similar
- Rotate secrets regularly

⚠️ **TOKEN STORAGE**
- Current implementation uses client-side token storage
- Production should use httpOnly, secure, sameSite cookies
- Implement Content Security Policy (CSP)

⚠️ **DATABASE**
- Current implementation uses in-memory storage
- Production must use real database (PostgreSQL, MongoDB)
- Implement connection pooling and query optimization

## Files

- `server.js` - Express server with JWT auth and protected routes
- `test-auth.js` - JWT authentication logic tests
- `AUTHENTICATION_ARCHITECTURE.md` - Detailed architecture and threat analysis
- `.env.example` - Environment variable template
- `.gitignore` - Excludes secrets and dependencies
