import { describe, expect, test, vi } from 'vitest';
import { requirePermissions, requireRoles } from './authenticate.js';

describe('authorization middleware', () => {
  test('allows only explicitly granted roles and permissions', () => {
    const next = vi.fn();
    const req = {
      auth: {
        user: { role: 'candidate' },
        permissions: ['resume:read']
      }
    };

    requireRoles('candidate')(req, {}, next);
    requirePermissions('resume:read')(req, {}, next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  test('returns a consistent forbidden error for missing authorization', () => {
    const next = vi.fn();

    requireRoles('admin')({ auth: { user: { role: 'candidate' } } }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN'
    });
  });
});
