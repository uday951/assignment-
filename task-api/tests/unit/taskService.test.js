const taskService = require('../../src/services/taskService');

describe('Task Service Unit Tests', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('getAll', () => {
    test('getAll() - returns empty array initially', () => {
      expect(taskService.getAll()).toEqual([]);
    });

    test('getAll() - returns all tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const tasks = taskService.getAll();
      expect(tasks.length).toBe(2);
      expect(tasks[0].title).toBe('Task 1');
      expect(tasks[1].title).toBe('Task 2');
    });

    test('getAll() - returns a copy of the tasks array', () => {
      const tasks = taskService.getAll();
      tasks.push({ title: 'Fake Task' });
      expect(taskService.getAll()).toEqual([]);
    });
  });

  describe('findById', () => {
    test('findById() - returns matching task', () => {
      const task = taskService.create({ title: 'Search Task' });
      const found = taskService.findById(task.id);
      expect(found).toBeDefined();
      expect(found.title).toBe('Search Task');
    });

    test('findById() - returns undefined if task not found', () => {
      expect(taskService.findById('non-existent-uuid')).toBeUndefined();
    });
  });

  describe('getByStatus', () => {
    test('getByStatus() - filters tasks by status', () => {
      taskService.create({ title: 'Todo 1', status: 'todo' });
      taskService.create({ title: 'In Progress 1', status: 'in_progress' });
      
      const todoTasks = taskService.getByStatus('todo');
      expect(todoTasks.length).toBe(1);
      expect(todoTasks[0].title).toBe('Todo 1');
    });

    test('getByStatus() - performs exact matches only', () => {
      taskService.create({ title: 'Todo 1', status: 'todo' });
      taskService.create({ title: 'Done 1', status: 'done' });
      
      // Exposes Bug 2: Substring matching in getByStatus ('do' matches both 'todo' and 'done')
      const matches = taskService.getByStatus('do');
      expect(matches.length).toBe(0);
    });
  });

  describe('getPaginated', () => {
    test('getPaginated() - returns the correct slice for page 1', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      taskService.create({ title: 'Task 3' });

      // Exposes Bug 1: Offset calculation computes page * limit (1 * 2 = 2) instead of (page - 1) * limit
      const page1 = taskService.getPaginated(1, 2);
      expect(page1.length).toBe(2);
      expect(page1[0].title).toBe('Task 1');
      expect(page1[1].title).toBe('Task 2');
    });

    test('getPaginated() - returns the correct slice for page 2', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      taskService.create({ title: 'Task 3' });

      // Note: If Bug 1 is not fixed, this might behave unexpectedly as well.
      // With Bug 1 fixed (offset = 2), page 2 should return starting from index 2.
      const page2 = taskService.getPaginated(2, 2);
      expect(page2.length).toBe(1);
      expect(page2[0].title).toBe('Task 3');
    });

    test('getPaginated() - handles limits exceeding total tasks', () => {
      taskService.create({ title: 'Task 1' });
      const result = taskService.getPaginated(1, 10);
      expect(result.length).toBe(1);
    });
  });

  describe('getStats', () => {
    test('getStats() - aggregates counts by status', () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'todo' });
      taskService.create({ title: 'T3', status: 'in_progress' });
      
      const stats = taskService.getStats();
      expect(stats.todo).toBe(2);
      expect(stats.in_progress).toBe(1);
      expect(stats.done).toBe(0);
    });

    test('getStats() - calculates overdue count correctly', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      
      taskService.create({ title: 'Overdue Task', status: 'todo', dueDate: pastDate.toISOString() });
      taskService.create({ title: 'Not Overdue Task', status: 'todo', dueDate: null });
      
      const stats = taskService.getStats();
      expect(stats.overdue).toBe(1);
    });

    test('getStats() - does not mark completed tasks as overdue', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      
      taskService.create({ title: 'Completed Task', status: 'done', dueDate: pastDate.toISOString() });
      
      const stats = taskService.getStats();
      expect(stats.overdue).toBe(0);
    });
  });

  describe('create', () => {
    test('create() - creates task with default fields', () => {
      const task = taskService.create({ title: 'New Task' });
      expect(task.id).toBeDefined();
      expect(task.title).toBe('New Task');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.completedAt).toBeNull();
      expect(task.createdAt).toBeDefined();
      expect(new Date(task.createdAt).toString()).not.toBe('Invalid Date');
    });
  });

  describe('update', () => {
    test('update() - updates provided fields of a task', () => {
      const task = taskService.create({ title: 'Original Title', priority: 'low' });
      const updated = taskService.update(task.id, { title: 'New Title' });
      expect(updated.title).toBe('New Title');
      expect(updated.priority).toBe('low'); // Unchanged
    });

    test('update() - returns null for non-existent ID', () => {
      expect(taskService.update('fake-id', { title: 'New Title' })).toBeNull();
    });
  });

  describe('remove', () => {
    test('remove() - deletes existing task and returns true', () => {
      const task = taskService.create({ title: 'To Delete' });
      const success = taskService.remove(task.id);
      expect(success).toBe(true);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    test('remove() - returns false for non-existent ID', () => {
      expect(taskService.remove('fake-id')).toBe(false);
    });
  });

  describe('completeTask', () => {
    test('completeTask() - marks task status as done and records completion date', () => {
      const task = taskService.create({ title: 'Finish Me', status: 'todo' });
      const completed = taskService.completeTask(task.id);
      expect(completed.status).toBe('done');
      expect(completed.completedAt).toBeDefined();
      expect(new Date(completed.completedAt).toString()).not.toBe('Invalid Date');
    });

    test('completeTask() - preserves task priority', () => {
      const task = taskService.create({ title: 'Finish Me', status: 'todo', priority: 'high' });
      
      // Exposes Bug 3: completeTask overrides priority to 'medium'
      const completed = taskService.completeTask(task.id);
      expect(completed.priority).toBe('high');
    });

    test('completeTask() - returns null for non-existent ID', () => {
      expect(taskService.completeTask('fake-id')).toBeNull();
    });

    test('completeTask() - does not overwrite completedAt for already completed tasks', () => {
      const task = taskService.create({ title: 'Already Done', status: 'todo' });
      const firstCompletion = taskService.completeTask(task.id);
      const firstTimestamp = firstCompletion.completedAt;

      // Sleep/delay to ensure new timestamp would be different (or just check if it generates a different one)
      // Since it's in a test, let's wait a tiny bit or mock Date, or verify it doesn't change it.
      // Exposes Bug 5: Re-completing overwrites completedAt
      const secondCompletion = taskService.completeTask(task.id);
      expect(secondCompletion.completedAt).toBe(firstTimestamp);
    });
  });

  describe('assignTask', () => {
    test('assignTask() - sets assignee on a task', () => {
      const task = taskService.create({ title: 'Task to Assign' });
      expect(task.assignee).toBeNull(); // Verifies assignee initializes to null

      const assigned = taskService.assignTask(task.id, 'Bob');
      expect(assigned).toBeDefined();
      expect(assigned.assignee).toBe('Bob');
    });

    test('assignTask() - returns null for non-existent ID', () => {
      expect(taskService.assignTask('fake-id', 'Bob')).toBeNull();
    });

    test('assignTask() - allows overwriting assignee', () => {
      const task = taskService.create({ title: 'Task to Reassign' });
      taskService.assignTask(task.id, 'Bob');
      const updated = taskService.assignTask(task.id, 'Charlie');
      expect(updated.assignee).toBe('Charlie');
    });
  });
});
