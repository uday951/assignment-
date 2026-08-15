const { validateCreateTask, validateUpdateTask, validateAssignTask } = require('../../src/utils/validators');

describe('Validators Unit Tests', () => {
  describe('validateCreateTask', () => {
    test('validateCreateTask() - returns null for a valid payload', () => {
      const payload = {
        title: 'Test Task',
        status: 'todo',
        priority: 'medium',
        dueDate: '2026-08-20T12:00:00.000Z',
      };
      expect(validateCreateTask(payload)).toBeNull();
    });

    test('validateCreateTask() - returns error for empty title', () => {
      expect(validateCreateTask({ title: '' })).toContain('title is required');
      expect(validateCreateTask({ title: '   ' })).toContain('title is required');
      expect(validateCreateTask({})).toContain('title is required');
    });

    test('validateCreateTask() - returns error for invalid status', () => {
      const payload = {
        title: 'Test Task',
        status: 'invalid_status',
      };
      expect(validateCreateTask(payload)).toContain('status must be one of');
    });

    test('validateCreateTask() - returns error for invalid date format', () => {
      const payload = {
        title: 'Test Task',
        dueDate: 'not-a-date',
      };
      expect(validateCreateTask(payload)).toContain('dueDate must be a valid ISO date string');
    });
  });

  describe('validateUpdateTask', () => {
    test('validateUpdateTask() - returns null for a valid partial payload', () => {
      expect(validateUpdateTask({ title: 'Updated Title' })).toBeNull();
      expect(validateUpdateTask({ priority: 'high' })).toBeNull();
      expect(validateUpdateTask({})).toBeNull();
    });

    test('validateUpdateTask() - rejects empty title string', () => {
      expect(validateUpdateTask({ title: '' })).toContain('title must be a non-empty string');
      expect(validateUpdateTask({ title: '  ' })).toContain('title must be a non-empty string');
    });

    test('validateUpdateTask() - rejects empty status string', () => {
      // Exposes Bug 4: Falsy status bypasses validation check
      expect(validateUpdateTask({ status: '' })).toContain('status must be one of');
    });

    test('validateUpdateTask() - rejects empty priority string', () => {
      // Exposes Bug 4: Falsy priority bypasses validation check
      expect(validateUpdateTask({ priority: '' })).toContain('priority must be one of');
    });
  });

  describe('validateAssignTask', () => {
    test('validateAssignTask() - returns null for a valid assignee', () => {
      expect(validateAssignTask({ assignee: 'Alice' })).toBeNull();
    });

    test('validateAssignTask() - rejects missing assignee', () => {
      expect(validateAssignTask({})).toContain('assignee is required');
      expect(validateAssignTask({ assignee: undefined })).toContain('assignee is required');
    });

    test('validateAssignTask() - rejects non-string assignee', () => {
      expect(validateAssignTask({ assignee: 123 })).toContain('assignee is required');
      expect(validateAssignTask({ assignee: null })).toContain('assignee is required');
    });

    test('validateAssignTask() - rejects empty/whitespace assignee string', () => {
      expect(validateAssignTask({ assignee: '' })).toContain('assignee is required');
      expect(validateAssignTask({ assignee: '   ' })).toContain('assignee is required');
    });
  });
});
