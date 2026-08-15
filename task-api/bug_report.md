# Bug Report

This bug report details the five bugs discovered during our test suite implementation and critical codebase analysis. All bugs have been successfully resolved, and their fixes are verified by our automated tests.

---

## Bug 1: Pagination Offset Calculation Skips Page 1

*   **Bug Title:** Pagination Offset Calculation Skips Page 1
*   **Exact File/Location:** [`task-api/src/services/taskService.js`](file:///d:/main_projects/THA%20Assignment/Take-Home-Assignment-The-Untested-API/task-api/src/services/taskService.js#L11-L14) (specifically in the `getPaginated` function)
*   **What the Code Was Doing:**
    ```javascript
    const getPaginated = (page, limit) => {
      const offset = page * limit;
      return tasks.slice(offset, offset + limit);
    };
    ```
*   **Why That Behavior is Incorrect:** When the client requests page `1` with a limit of `10`, the offset is calculated as `1 * 10 = 10`. This slices the array starting at index 10, skipping index 0 to 9, which represents the entire first page of tasks.
*   **How We Reproduced It Manually:**
    1. Seeded the in-memory database with 3 tasks.
    2. Sent a request: `GET /tasks?page=1&limit=2`
    3. Checked the returned list and observed that only the 3rd task (index 2) was returned, meaning the first two tasks were skipped.
*   **Expected Behavior:** Requesting page 1 should return tasks starting from index 0.
*   **Actual Behavior:** Returned tasks starting from index equal to `limit` (page 2's start).
*   **How the Fix Works:** Corrected the formula to calculate offset relative to a 1-based page index:
    ```javascript
    const offset = (page - 1) * limit;
    ```
*   **Test That Verifies the Fix:**
    *   Unit test: `getPaginated() - returns the correct slice for page 1` inside `tests/unit/taskService.test.js`.
    *   Integration test: `GET /tasks?page=1&limit=2 - returns paginated tasks` inside `tests/integration/tasks.routes.test.js`.

---

## Bug 2: Status Filtering uses Substring Matching Instead of Exact Match

*   **Bug Title:** Status Filtering uses Substring Matching Instead of Exact Match
*   **Exact File/Location:** [`task-api/src/services/taskService.js`](file:///d:/main_projects/THA%20Assignment/Take-Home-Assignment-The-Untested-API/task-api/src/services/taskService.js#L9) (specifically in the `getByStatus` function)
*   **What the Code Was Doing:**
    ```javascript
    const getByStatus = (status) => tasks.filter((t) => t.status.includes(status));
    ```
*   **Why That Behavior is Incorrect:** Status filtering should match the status categories (`'todo'`, `'in_progress'`, or `'done'`) exactly. By using `.includes()`, a request to filter status by a substring like `'do'` will match both `'todo'` and `'done'`, returning an incorrect combination of finished and unfinished tasks.
*   **How We Reproduced It Manually:**
    1. Seeded the database with one task in `'todo'` status and one in `'done'` status.
    2. Sent a request: `GET /tasks?status=do`
    3. Observed that both tasks were returned in the response array.
*   **Expected Behavior:** Filtering by `'do'` should return an empty array, as `'do'` is not a valid task status.
*   **Actual Behavior:** Returned both `'todo'` and `'done'` tasks.
*   **How the Fix Works:** Replaced substring containment check with strict equality:
    ```javascript
    const getByStatus = (status) => tasks.filter((t) => t.status === status);
    ```
*   **Test That Verifies the Fix:**
    *   Unit test: `getByStatus() - performs exact matches only` inside `tests/unit/taskService.test.js`.

---

## Bug 3: Task Completion Resets Task Priority to Medium

*   **Bug Title:** Task Completion Resets Task Priority to Medium
*   **Exact File/Location:** [`task-api/src/services/taskService.js`](file:///d:/main_projects/THA%20Assignment/Take-Home-Assignment-The-Untested-API/task-api/src/services/taskService.js#L68-L72) (specifically in the `completeTask` function)
*   **What the Code Was Doing:**
    ```javascript
    const updated = {
      ...task,
      priority: 'medium',
      status: 'done',
      completedAt: new Date().toISOString(),
    };
    ```
*   **Why That Behavior is Incorrect:** Completing a task should transition its status to `'done'` and log completion timestamps. It should not modify unrelated fields like its priority level (e.g. downgrading a high-priority task to medium).
*   **How We Reproduced It Manually:**
    1. Created a task with priority set to `'high'`.
    2. Sent a request: `PATCH /tasks/:id/complete`
    3. Inspected the response payload and saw that the task's priority had been changed to `'medium'`.
*   **Expected Behavior:** Priority field remains `'high'` when marked complete.
*   **Actual Behavior:** Priority field is hardcoded back to `'medium'`.
*   **How the Fix Works:** Removed the hardcoded priority field assignment from the update object so it retains its existing value from the spread task object:
    ```javascript
    const updated = {
      ...task,
      status: 'done',
      completedAt: new Date().toISOString(),
    };
    ```
*   **Test That Verifies the Fix:**
    *   Unit test: `completeTask() - preserves task priority` inside `tests/unit/taskService.test.js`.

---

## Bug 4: Optional Parameter Validation Bypassed for Falsy Values

*   **Bug Title:** Optional Parameter Validation Bypassed for Falsy Values
*   **Exact File/Location:** [`task-api/src/utils/validators.js`](file:///d:/main_projects/THA%20Assignment/Take-Home-Assignment-The-Untested-API/task-api/src/utils/validators.js#L8, L11, L24, L27) (inside `validateCreateTask` and `validateUpdateTask`)
*   **What the Code Was Doing:**
    ```javascript
    if (body.status && !VALID_STATUSES.includes(body.status))
    ```
*   **Why That Behavior is Incorrect:** The validators check optional fields using truthiness (e.g., `body.status`). If an empty string `""` is explicitly passed as the status during a creation or update, `body.status` evaluates to falsy. This skips the validator check, returning `null` (valid). The route then merges the payload, saving the invalid empty string `""` as the task's status.
*   **How We Reproduced It Manually:**
    1. Sent a request: `PUT /tasks/:id` with `{ status: "" }` (empty string).
    2. Observed that the server responded with `200 OK` instead of rejecting the payload, and updated the task's status in memory to `""`.
*   **Expected Behavior:** Returns `400 Bad Request` with a validation error message because `""` is not a valid status in `VALID_STATUSES`.
*   **Actual Behavior:** The server accepts the payload and updates the task's status to `""`.
*   **How the Fix Works:** Switched validator checks from truthy checks to strict existence checks (`!== undefined`), ensuring explicitly passed empty strings are validated:
    ```javascript
    if (body.status !== undefined && !VALID_STATUSES.includes(body.status))
    ```
*   **Test That Verifies the Fix:**
    *   Validation test: `validateUpdateTask() - rejects empty status string` inside `tests/validation/validators.test.js`.
    *   Integration test: `PUT /tasks/:id - returns 400 on validation bypass with empty string status` inside `tests/integration/tasks.routes.test.js`.

---

## Bug 5: Completing an Already Completed Task Overwrites `completedAt` Timestamp

*   **Bug Title:** Completing an Already Completed Task Overwrites `completedAt` Timestamp
*   **Exact File/Location:** [`task-api/src/services/taskService.js`](file:///d:/main_projects/THA%20Assignment/Take-Home-Assignment-The-Untested-API/task-api/src/services/taskService.js#L63-L77) (specifically in the `completeTask` function)
*   **What the Code Was Doing:**
    ```javascript
    const completeTask = (id) => {
      const task = findById(id);
      if (!task) return null;
      // ...
      const updated = {
        ...task,
        status: 'done',
        completedAt: new Date().toISOString(),
      };
      // ...
    ```
*   **Why That Behavior is Incorrect:** When a task is already completed, subsequent completion requests should not overwrite the original completion timestamp. The completion time must reflect the first instance when the task was finished.
*   **How We Reproduced It Manually:**
    1. Created a task, then completed it: `PATCH /tasks/:id/complete`. Note the returned `completedAt` timestamp.
    2. Sent another `PATCH /tasks/:id/complete` to the same task.
    3. Observed that the returned task contains a new, updated `completedAt` timestamp matching the current time.
*   **Expected Behavior:** The second request should return the task with the original `completedAt` timestamp unchanged.
*   **Actual Behavior:** The `completedAt` timestamp is overwritten with a new timestamp.
*   **How the Fix Works:** Added a state check at the beginning of the `completeTask` function to exit early and return the task object unmodified if its status is already `'done'`:
    ```javascript
    if (task.status === 'done') return task;
    ```
*   **Test That Verifies the Fix:**
    *   Unit test: `completeTask() - does not overwrite completedAt for already completed tasks` inside `tests/unit/taskService.test.js`.
