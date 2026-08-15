# Take-Home Assignment: Task Manager API

A robust, fully tested Node.js & Express REST API for managing tasks. This codebase implements structural state management, strict input schema validation, and comes with a 100% passing test suite providing **95.77% overall code coverage**.

---

## Project Overview & Architecture

The application is structured following a **Layered Architecture** pattern separating concerns across three distinct layers:
*   **Routing Layer (`src/routes/tasks.js`):** Maps HTTP request methods and paths, validates client payloads, delegates business actions to the Service layer, and structures HTTP responses.
*   **Service Layer (`src/services/taskService.js`):** Encapsulates the business logic, handles task entity lifecycles, aggregates metrics, and interfaces with the memory-based data store.
*   **Data Access Layer (In-Memory Array):** A local array (`let tasks = []`) stored in runtime memory. All write and read operations query this array synchronously.

---

## Getting Started

### Prerequisites
*   Node.js (v18 or higher recommended)
*   npm (v9 or higher)

### Setup Instructions
Navigate to the project source directory:
```bash
cd task-api
npm install
```

### How to Run the Server
Starts the Express API server on port 3000:
```bash
npm start
```
The server will run at: `http://localhost:3000`

### How to Run Tests
Executes Jest to run the complete automated test suite (53 tests total):
```bash
npm test
```

### How to Run Coverage
Runs the tests and prints a tabular statement-by-statement coverage report to the console:
```bash
npm run coverage
```

---

## API Endpoint Reference

| Method   | Path                  | Description |
| :---     | :---                  | :--- |
| `GET`    | `/tasks`              | Returns all tasks. Supports filters `?status=` and pagination `?page=&limit=`. |
| `POST`   | `/tasks`              | Creates a new task. Requires `title`. |
| `PUT`    | `/tasks/:id`          | Updates the task matching `:id` with provided fields. |
| `PATCH`  | `/tasks/:id/complete` | Marks the task matching `:id` as done. |
| `PATCH`  | `/tasks/:id/assign`   | Assigns a task to a user. |
| `DELETE` | `/tasks/:id`          | Deletes the task matching `:id` (returns `240` / `204 No Content`). |
| `GET`    | `/tasks/stats`        | Returns counts of tasks grouped by status and counts of overdue tasks. |

---

## Discovered Bugs & Resolutions

During critical path analysis and test execution, five key defects were identified and fixed:
1.  **Bug 1 (Pagination Offset Calculation):** Fixed offset formula in `taskService.getPaginated` from `page * limit` to `(page - 1) * limit`. This corrects page indexing so the first page of results is no longer skipped.
2.  **Bug 2 (Status Substring Matches):** Switched status query filtering in `taskService.getByStatus` from `.includes()` matching to strict equality (`===`) to prevent incorrect category inclusion (e.g. substring `'do'` matching both `'todo'` and `'done'`).
3.  **Bug 3 (Task Completion Priority Reset):** Removed a hardcoded `priority: 'medium'` reassignment in `taskService.completeTask` to preserve the original task priority during completion transitions.
4.  **Bug 4 (Validator Bypass for Falsy Values):** Switched status, priority, and date parsing truthiness checks (`if (body.status)`) in `validators.js` to strict existence checks (`!== undefined`) so that invalid inputs like empty strings `""` are rejected.
5.  **Bug 5 (Re-completion Timestamp Overwrite):** Added an early return check in `completeTask` to preserve the original timestamp if the task's status is already `'done'`.

For full replication steps, manual reproduction commands, and detailed fixes, consult the [**Bug Report**](./task-api/bug_report.md).

---

## New Feature: Task Assignment

The endpoint `PATCH /tasks/:id/assign` has been added to allow task assignment to a specific user.

### Endpoint Details
*   **Endpoint:** `PATCH /tasks/:id/assign`
*   **Request Body:**
    ```json
    { "assignee": "Alice" }
    ```
*   **Validation Rules:**
    *   The `assignee` key must be present in the request body.
    *   The value of `assignee` must be a string.
    *   The string must be non-empty and cannot consist solely of whitespace characters.
    *   Failure to meet these rules returns `400 Bad Request` with an descriptive error message.
*   **Success Response:** Returns `200 OK` with the fully updated task object:
    ```json
    {
      "id": "2b6b23d9-95e2-411a-8c54-ad4b971a8a25",
      "title": "Write unit tests",
      "description": "",
      "status": "todo",
      "priority": "high",
      "dueDate": null,
      "assignee": "Alice",
      "completedAt": null,
      "createdAt": "2026-08-15T12:00:00.000Z"
    }
    ```
*   **Non-existent Task (404) Behavior:** If the task `:id` does not exist in memory, the server returns `404 Not Found` with `{ "error": "Task not found" }`.

### Assignee Design Decisions & Trade-offs
*   **Initialization as `null`:** In `taskService.create`, the `assignee` attribute of new tasks is initialized to `null`. This matches database design best practices by keeping the schema uniform across all task instances, ensuring fields like `dueDate`, `completedAt`, and `assignee` default to the same empty type if omitted.
*   **Overwriting Assignments:** Re-assignment of tasks is allowed. An assigned task can be assigned to a different user, or reassigned to the same user without restriction.
*   **No Completion Block:** Completed tasks can still be assigned or reassigned. This is justified by real-world needs where managers need to record who completed historical tasks.

---

## Testing Approach

We designed our testing strategy to test contract behaviors and business logic thoroughly without exposing implementation detail helpers:
*   **Validation Tests (`tests/validation/validators.test.js`):** Tests the creation, update, and assignment input validators.
*   **Unit Tests (`tests/unit/taskService.test.js`):** Direct tests checking the service layer API, array mutation limits, statistics aggregates, and date boundary checks.
*   **Integration Tests (`tests/integration/tasks.routes.test.js`):** Uses Supertest to send HTTP requests to the Express application and verifies status codes, validation responses, and output formats.

---

## Data Store Limitations

The API relies on an in-memory data store represented by a Javascript array. This brings key design limits:
1.  **State Volatility:** Data is stored in memory. Every time the server restarts, crashes, or is stopped, the entire state is lost.
2.  **Concurrency Issues:** Javascript is single-threaded, which protects the array from concurrent modifications. However, there are no thread-safe transactions or locking mechanisms, meaning complex sequential operations are subject to race conditions if asynchronous databases were integrated later.
3.  **Horizontal Scalability Limits:** If the application is scaled to run on multiple server nodes, states are not synchronized. A client querying one instance will not see tasks created on another node. A persistent database is required for production scaling.
