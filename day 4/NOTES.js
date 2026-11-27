/**
 * Day 4 - Express Middleware & Validation
 * Public Transport Companion (route search and service disruption notices)
 *
 * IMPLEMENTATION DECISIONS & TRADE-OFFS:
 *
 * 1. MIDDLEWARE ARCHITECTURE
 *    - Decision: Separate middleware for Request ID and Logging
 *    - Trade-off: More modular vs. slightly more complex
 *    - Benefit: Each middleware has single responsibility, easier to test
 *
 * 2. VALIDATION STRATEGY
 *    - Decision: express-validator with centralized validate() helper
 *    - Trade-off: More verbose validation rules vs. consistent error handling
 *    - Benefit: Declarative validation, auto-generated error messages, DRY code
 *
 * 3. ERROR HANDLING
 *    - Decision: Centralized error middleware with development stack traces
 *    - Trade-off: One place for all errors vs. less granular control per route
 *    - Benefit: Consistent error response format, easier debugging in dev
 *
 * 4. REQUEST ID GENERATION
 *    - Decision: Accept X-Request-ID header or generate UUID
 *    - Trade-off: Client control vs. guaranteed unique IDs
 *    - Benefit: Distributed tracing when clients provide IDs, fallback to UUID
 *
 * 5. DATA STORAGE
 *    - Decision: In-memory arrays for routes and disruptions
 *    - Trade-off: Simple setup vs. no persistence
 *    - Benefit: Easy to prototype and test without database setup
 *
 * 6. RESPONSE FORMAT
 *    - Decision: Consistent { success, data/errors } structure
 *    - Trade-off: Extra wrapping vs. clear API contract
 *    - Benefit: Frontend can easily check success flag, type-safe responses
 *
 * 7. LOGGING IMPLEMENTATION
 *    - Decision: Console logging with timestamps and request IDs
 *    - Trade-off: Simple vs. not production-ready (no log rotation, levels)
 *    - Benefit: Sufficient for demonstration, easy to upgrade to Winston/Pino
 *
 * VALIDATION RULES:
 *
 * Route Search (/api/routes/search):
 * - origin: required string
 * - destination: required string
 * - type: optional enum [metro, bus, any]
 * - maxTransfers: optional integer 0-5
 *
 * Disruptions Query (/api/disruptions):
 * - routeId: optional integer
 * - severity: optional enum [low, medium, high]
 * - active: optional boolean
 *
 * Disruption Report (/api/disruptions POST):
 * - routeId: required positive integer
 * - type: required enum [delay, cancellation, maintenance, accident]
 * - severity: required enum [low, medium, high]
 * - message: required string 10-500 chars
 * - startTime: required ISO8601 date
 * - estimatedEnd: optional ISO8601 date
 *
 * CUSTOM MIDDLEWARE:
 *
 * 1. Request ID Middleware:
 *    - Checks for X-Request-ID header
 *    - Generates UUID if not present
 *    - Sets X-Request-ID response header
 *    - Enables request tracing across services
 *
 * 2. Logging Middleware:
 *    - Logs timestamp, request ID, method, path
 *    - Logs query parameters and body
 *    - Logs response status
 *    - Helps with debugging and monitoring
 *
 * CENTRALIZED ERROR HANDLING:
 *
 * - Catches all errors from routes
 * - Logs error with request ID
 * - Returns consistent error JSON
 * - Includes stack trace in development mode
 * - Handles 404s separately
 *
 * TO RUN:
 * 1. npm install
 * 2. npm start  (starts server on port 3000)
 * 3. npm test   (runs test suite against server)
 *
 * The test.js file demonstrates both valid and invalid requests,
 * showing how validation catches errors and middleware logs all activity.
 */

console.log('See comments in this file for implementation notes and trade-offs');
