# Linux Troubleshooting - Document Approval Workflow Service

## Context
Document approval workflow service requires version history tracking and approval permissions. Service fails to bind to port 8080.

## 5 Linux Commands Used

1. **`ps aux | head -20`**
   - Inspect running processes
   - Identifies conflicting processes and resource usage
   - Used to check if approval service is already running

2. **`df -h`**
   - Check disk space and mount points
   - Ensures sufficient storage for document version history
   - Verifies filesystem health

3. **`ss -tulpn`**
   - List listening TCP/UDP ports with process info
   - Identifies port conflicts (e.g., port 8080 already in use)
   - Shows which process is blocking the required port

4. **`lsof -i :8080`**
   - List open files/network connections on specific port
   - Directly identifies process holding port 8080
   - Used to locate conflicting approval service instance

5. **`journalctl -u approval-service -n 50`**
   - View recent systemd service logs
   - Debugs startup failures and permission errors
   - Shows detailed error messages for binding failures

## Troubleshooting Scenario: Port Binding Failure

### Issue
Document approval service fails to start with "Address already in use" error on port 8080.

### Root Cause
Previous instance of approval service crashed without releasing the port, or another process (e.g., development server) is using port 8080.

### Resolution Steps
```bash
# 1. Identify process using port 8080
ss -tulpn | grep :8080
# Output: tcp LISTEN 0 5 0.0.0.0:8080 0.0.0.0:* users:(("node",pid=1234,fd=10))

# 2. Kill conflicting process
kill 1234

# 3. Verify port is free
ss -tulpn | grep :8080
# (no output = port available)

# 4. Start approval service
systemctl start approval-service

# 5. Verify service is running
systemctl status approval-service
```

## Implementation Note

**Service Port Management:** Document approval workflow service must implement graceful shutdown to release ports. Use systemd socket activation or process managers (PM2, supervisord) to handle port cleanup on crash. Monitor with health checks to detect zombie processes holding approval permissions locks.

## Edge Case Demonstration

### Scenario: Permission denied for binding to privileged port (< 1024)

**Problem:** Service configured to use port 80 (privileged) runs as non-root user.
```bash
$ ./approval_service.sh
ERROR: bind() failed: Permission denied
```

**Diagnosis:**
```bash
# Check service user
ps aux | grep approval
# Output: suhani  1234 ... ./approval_service.sh

# Verify port range
ss -tulpn | grep :80
# Shows no process, but user lacks permission
```

**Solution:**
1. Use non-privileged port (e.g., 8080) - RECOMMENDED
2. Run service with `sudo` - NOT RECOMMENDED for security
3. Use `setcap` to grant port binding capability:
   ```bash
   sudo setcap 'cap_net_bind_service=+ep' /usr/local/bin/approval_service
   ```
4. Configure systemd with `AmbientCapabilities=CAP_NET_BIND_SERVICE`

**Note:** For document approval workflows handling sensitive permissions, running as root is a security risk. Prefer non-privileged ports with reverse proxy (nginx) for production.
