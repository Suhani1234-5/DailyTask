require('dotenv').config();
const jwt = require('jsonwebtoken');

// ===== JWT TOKEN VERIFICATION TEST =====
console.log('🔐 JWT Authentication Test\n');

// Test 1: Token Generation
console.log('Test 1: Generating JWT token...');
const testPayload = {
  id: 1,
  username: 'admin',
  role: 'admin'
};

const token = jwt.sign(testPayload, process.env.JWT_SECRET, { expiresIn: '15m' });
console.log('✓ Token generated successfully');
console.log(`Token: ${token.substring(0, 50)}...\n`);

// Test 2: Token Verification
console.log('Test 2: Verifying JWT token...');
try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  console.log('✓ Token verified successfully');
  console.log('Decoded payload:', decoded);
  console.log('Expires at:', new Date(decoded.exp * 1000).toISOString(), '\n');
} catch (error) {
  console.log('✗ Token verification failed:', error.message, '\n');
}

// Test 3: Invalid Token
console.log('Test 3: Verifying invalid token...');
try {
  jwt.verify('invalid.token.here', process.env.JWT_SECRET);
  console.log('✗ Should have failed but didn\'t\n');
} catch (error) {
  console.log('✓ Invalid token correctly rejected');
  console.log('Error:', error.message, '\n');
}

// Test 4: Token Expiry
console.log('Test 4: Testing token expiry...');
const expiredToken = jwt.sign(testPayload, process.env.JWT_SECRET, { expiresIn: '0s' });
setTimeout(() => {
  try {
    jwt.verify(expiredToken, process.env.JWT_SECRET);
    console.log('✗ Expired token should have been rejected\n');
  } catch (error) {
    console.log('✓ Expired token correctly rejected');
    console.log('Error:', error.message, '\n');
  }
}, 1000);

// Test 5: Role Check Logic
console.log('Test 5: Role-based access control logic...');
function checkRole(userRoles, requiredRoles) {
  return requiredRoles.some(role => userRoles.includes(role));
}

const adminRoles = ['admin'];
const viewerRoles = ['viewer'];

console.log(`Admin accessing admin route: ${checkRole(adminRoles, ['admin']) ? '✓ Allowed' : '✗ Denied'}`);
console.log(`Admin accessing viewer route: ${checkRole(adminRoles, ['viewer']) ? '✓ Allowed' : '✗ Denied'}`);
console.log(`Viewer accessing admin route: ${checkRole(viewerRoles, ['admin']) ? '✓ Allowed' : '✗ Denied'}`);
console.log(`Viewer accessing viewer route: ${checkRole(viewerRoles, ['viewer']) ? '✓ Allowed' : '✗ Denied'}\n`);

// Test 6: Ownership Check Logic
console.log('Test 6: Resource ownership check logic...');
function checkOwnership(resourceOwnerId, userId, userRole) {
  if (userRole === 'admin') return true;
  return resourceOwnerId === userId;
}

console.log(`Admin accessing user's resource: ${checkOwnership(2, 1, 'admin') ? '✓ Allowed' : '✗ Denied'}`);
console.log(`User 1 accessing their own resource: ${checkOwnership(1, 1, 'viewer') ? '✓ Allowed' : '✗ Denied'}`);
console.log(`User 1 accessing user 2's resource: ${checkOwnership(2, 1, 'viewer') ? '✓ Allowed' : '✗ Denied'}\n`);

console.log('✅ All authentication tests completed!');
