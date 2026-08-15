const request = require('supertest');
const app = require('../../src/app');
const taskService = require('../../src/services/taskService');

describe('Task API Routes Integration Tests', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /tasks', () => {
    test('GET /tasks - returns 200 and all tasks', async () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });

      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
    });

    test('GET /tasks?status=todo - filters response by status', async () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'in_progress' });

      const res = await request(app).get('/tasks?status=todo');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].title).toBe('T1');
    });

    test('GET /tasks?page=1&limit=2 - returns paginated tasks', async () => {
      taskService.create({ title: 'T1' });
      taskService.create({ title: 'T2' });
      taskService.create({ title: 'T3' });

      // Exposes Bug 1 at HTTP level
      const res = await request(app).get('/tasks?page=1&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(2);
      expect(res.body[0].title).toBe('T1');
      expect(res.body[1].title).toBe('T2');
    });
  });

  describe('GET /tasks/stats', () => {
    test('GET /tasks/stats - returns counts and overdue stats', async () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'done' });

      const res = await request(app).get('/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        todo: 1,
        in_progress: 0,
        done: 1,
        overdue: 0,
      });
    });
  });

  describe('POST /tasks', () => {
    test('POST /tasks - creates task with valid body', async () => {
      const payload = {
        title: 'New Integration Task',
        priority: 'high',
      };

      const res = await request(app)
        .post('/tasks')
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.title).toBe('New Integration Task');
      expect(res.body.priority).toBe('high');
    });

    test('POST /tasks - returns 400 when title is missing', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ priority: 'high' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('PUT /tasks/:id', () => {
    test('PUT /tasks/:id - updates task with valid fields', async () => {
      const task = taskService.create({ title: 'Old Title', priority: 'medium' });

      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'New Title', priority: 'high' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('New Title');
      expect(res.body.priority).toBe('high');
    });

    test('PUT /tasks/:id - returns 404 if task not found', async () => {
      const res = await request(app)
        .put('/tasks/non-existent-uuid')
        .send({ title: 'New Title' });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Task not found');
    });

    test('PUT /tasks/:id - returns 400 on validation bypass with empty string status', async () => {
      const task = taskService.create({ title: 'Valid Task', status: 'todo' });

      // Exposes Bug 4 at HTTP level: falsy status gets set to "" bypass validation
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ status: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    test('PATCH /tasks/:id/complete - marks task complete', async () => {
      const task = taskService.create({ title: 'Incomplete Task', status: 'todo' });

      const res = await request(app).patch(`/tasks/${task.id}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('done');
      expect(res.body.completedAt).toBeDefined();
    });

    test('PATCH /tasks/:id/complete - returns 404 if task not found', async () => {
      const res = await request(app).patch('/tasks/non-existent-uuid/complete');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Task not found');
    });
  });

  describe('DELETE /tasks/:id', () => {
    test('DELETE /tasks/:id - deletes task and returns 204', async () => {
      const task = taskService.create({ title: 'To Delete' });

      const res = await request(app).delete(`/tasks/${task.id}`);
      expect(res.status).toBe(204);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    test('DELETE /tasks/:id - returns 404 if task not found', async () => {
      const res = await request(app).delete('/tasks/non-existent-uuid');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Task not found');
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    test('PATCH /tasks/:id/assign - assigns task with valid assignee', async () => {
      const task = taskService.create({ title: 'Task to Assign' });

      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Alice' });

      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('Alice');
    });

    test('PATCH /tasks/:id/assign - returns 400 when assignee is invalid/empty', async () => {
      const task = taskService.create({ title: 'Task to Assign' });

      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    test('PATCH /tasks/:id/assign - returns 404 if task not found', async () => {
      const res = await request(app)
        .patch('/tasks/non-existent-uuid/assign')
        .send({ assignee: 'Alice' });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Task not found');
    });
  });
});
