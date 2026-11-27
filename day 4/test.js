const http = require('http');

const PORT = 3000;
const HOST = 'localhost';

// Helper function to make HTTP requests
function makeRequest(method, path, data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, `http://${HOST}:${PORT}`);
    const options = {
      hostname: HOST,
      port: PORT,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Delay helper
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Test cases
async function runTests() {
  console.log('=== Public Transport Companion API Tests ===\n');

  // Test 1: Valid route search
  console.log('--- Test 1: Valid Route Search ---');
  console.log('Request: GET /api/routes/search?origin=Central&destination=North&type=metro');
  try {
    const response = await makeRequest('GET', '/api/routes/search?origin=Central&destination=North&type=metro');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 2: Invalid route search (missing required field)
  console.log('\n--- Test 2: Invalid Route Search (Missing Origin) ---');
  console.log('Request: GET /api/routes/search?destination=North');
  try {
    const response = await makeRequest('GET', '/api/routes/search?destination=North');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 3: Invalid route search (invalid type)
  console.log('\n--- Test 3: Invalid Route Search (Invalid Type) ---');
  console.log('Request: GET /api/routes/search?origin=Central&destination=North&type=invalid');
  try {
    const response = await makeRequest('GET', '/api/routes/search?origin=Central&destination=North&type=invalid');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 4: Valid disruptions query
  console.log('\n--- Test 4: Valid Disruptions Query ---');
  console.log('Request: GET /api/disruptions?severity=medium');
  try {
    const response = await makeRequest('GET', '/api/disruptions?severity=medium');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 5: Invalid disruptions query (invalid severity)
  console.log('\n--- Test 5: Invalid Disruptions Query (Invalid Severity) ---');
  console.log('Request: GET /api/disruptions?severity=critical');
  try {
    const response = await makeRequest('GET', '/api/disruptions?severity=critical');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 6: Valid disruption report
  console.log('\n--- Test 6: Valid Disruption Report ---');
  console.log('Request: POST /api/disruptions');
  const validDisruption = {
    routeId: 2,
    type: 'delay',
    severity: 'high',
    message: 'Major signal failure causing 30 minute delays',
    startTime: new Date().toISOString(),
    estimatedEnd: new Date(Date.now() + 3600000).toISOString()
  };
  console.log('Body:', JSON.stringify(validDisruption, null, 2));
  try {
    const response = await makeRequest('POST', '/api/disruptions', validDisruption);
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 7: Invalid disruption report (missing required field)
  console.log('\n--- Test 7: Invalid Disruption Report (Missing Type) ---');
  console.log('Request: POST /api/disruptions');
  const invalidDisruption = {
    routeId: 2,
    severity: 'high',
    message: 'Test message',
    startTime: new Date().toISOString()
  };
  console.log('Body:', JSON.stringify(invalidDisruption, null, 2));
  try {
    const response = await makeRequest('POST', '/api/disruptions', invalidDisruption);
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 8: Invalid disruption report (invalid type enum)
  console.log('\n--- Test 8: Invalid Disruption Report (Invalid Type) ---');
  console.log('Request: POST /api/disruptions');
  const invalidTypeDisruption = {
    routeId: 2,
    type: 'fire',
    severity: 'high',
    message: 'Test message',
    startTime: new Date().toISOString()
  };
  console.log('Body:', JSON.stringify(invalidTypeDisruption, null, 2));
  try {
    const response = await makeRequest('POST', '/api/disruptions', invalidTypeDisruption);
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 9: 404 error
  console.log('\n--- Test 9: 404 Not Found ---');
  console.log('Request: GET /api/nonexistent');
  try {
    const response = await makeRequest('GET', '/api/nonexistent');
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }
  await delay(500);

  // Test 10: Custom request ID
  console.log('\n--- Test 10: Custom Request ID ---');
  console.log('Request: GET /api/routes/search?origin=Central&destination=North with X-Request-ID header');
  try {
    const response = await makeRequest('GET', '/api/routes/search?origin=Central&destination=North', null, {
      'X-Request-ID': 'my-custom-request-123'
    });
    console.log(`Status: ${response.statusCode}`);
    console.log('Response:', JSON.stringify(response.body, null, 2));
    console.log('Request ID:', response.headers['x-request-id']);
  } catch (error) {
    console.error('Error:', error.message);
  }

  console.log('\n=== Tests Complete ===');
}

// Run tests
console.log('Starting server...');
const { spawn } = require('child_process');
const server = spawn('node', ['server.js'], { cwd: __dirname });

server.stdout.on('data', (data) => {
  console.log(data.toString());
});

server.stderr.on('data', (data) => {
  console.error(data.toString());
});

// Wait for server to start, then run tests
setTimeout(() => {
  runTests().then(() => {
    console.log('\nShutting down server...');
    server.kill();
  });
}, 2000);
