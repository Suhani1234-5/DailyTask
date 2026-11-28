# Document Approval Workflow - Implementation Notes

## Overview
A React component for managing document version history with approval permissions, demonstrating proper state ownership, reusable components, and comprehensive state handling.

## State Ownership

### Parent Component (App)
- **documentVersions**: Source of truth for all version data
  - Owned by parent to ensure single source of truth
  - Mutations (approve) happen here and flow down via props
  - Prevents state synchronization issues

- **loading**: Controls loading state across entire view
  - Centralized at top level affects all children
  - Children don't need individual loading states

- **error**: Centralized error handling
  - Single error state for the entire workflow
  - Prevents error cascades and simplifies error boundaries

- **currentUser**: User context and permissions
  - Passed to children to control access patterns
  - Determines which actions are available

### Child Component State
- **DocumentVersionList**: `expandedVersionId` (local UI state)
  - Pure UI concern, doesn't affect data
  - Encapsulated within component, doesn't bubble up

- **PermissionBadge**: No state (pure presentational)
  - Receives all data via props
  - Predictable rendering, easy to test

- **ApprovalStatus**: No state (pure presentational)
  - Deterministic output based on props
  - No side effects

## Reusable Components

### 1. PermissionBadge
**Purpose**: Display user/role permissions with visual styling
**Props**: `permission` (string), `size` (enum: small/medium/large)
**Reusability**: Can be used anywhere permission levels need display
**State**: None (pure presentational)

### 2. ApprovalStatus
**Purpose**: Show approval status with icons and approver info
**Props**: `status` (enum: pending/approved/rejected), `approver` (string)
**Reusability**: Can display approval status for any entity
**State**: None (pure presentational)

### 3. DocumentVersionList
**Purpose**: Display and interact with version history
**Props**: `versions` (array), `currentUser` (object), `onApprove` (function), `canApprove` (boolean)
**Reusability**: Can display any list of versioned items
**State**: `expandedVersionId` (local UI state only)

## State Handling

### Loading State
- Shows spinner and message during data fetch
- Blocks interaction with version list
- Renders entire loading view, not just components

### Empty State
- Displays when no versions exist
- Provides clear user guidance
- Includes call-to-action for first version

### Error State
- Shows error message with retry option
- Graceful degradation instead of crash
- Provides user path to recovery

## Edge Case: Concurrent Approvals

**Scenario**: Two users click "Approve" on the same version simultaneously

**Current Implementation**: Last write wins (basic optimistic update)

**Production Solutions**:
1. **Optimistic Updates with Conflict Resolution**
   - Send approval request with version/timestamp
   - Server rejects if version changed since fetch
   - Client re-fetches and shows conflict UI

2. **Server-Side Locking**
   - Acquire lock on document before approval
   - Prevent concurrent modifications
   - Release lock after transaction completes

3. **Event Sourcing**
   - Approval as immutable event
   - Rebuild state from event stream
   - Natural ordering prevents conflicts

**Demonstration**: The "Simulate Auto-Approve All" button shows how rapid state updates work in the current implementation.

## Data Flow

```
User Action → App (state update) → Props → DocumentVersionList → Render
```

Unidirectional data flow ensures:
- Predictable state changes
- Easy debugging (state changes in one place)
- No prop drilling for actions (callbacks passed down)

## Permission Model

**Permission Levels**:
- `owner`: Full control, can delete
- `editor`: Can modify and create versions
- `viewer`: Read-only access
- `approver`: Can approve/reject versions

**Access Control**:
- Approve button only shown if user has `approver` permission
- Version permissions displayed for transparency
- Current user permissions shown in header

## Testing Recommendations

1. **Unit Tests**:
   - PermissionBadge renders correct colors
   - ApprovalStatus shows correct icon/label
   - DocumentVersionList expands/collapses correctly

2. **Integration Tests**:
   - Approval updates version status
   - Loading → Empty → Success flow
   - Error retry triggers refetch

3. **Edge Case Tests**:
   - Empty versions array
   - All versions approved
   - User without approver permission
   - Rapid consecutive approvals

## Performance Considerations

- Version list renders as single component (not individual Version components)
- Could virtualize for large version counts (100+ versions)
- Local state (expandedVersionId) doesn't trigger parent re-renders
- Memoization possible for PermissionBadge and ApprovalStatus
