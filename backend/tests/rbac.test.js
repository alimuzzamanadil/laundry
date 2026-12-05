import test from 'node:test';
import assert from 'node:assert/strict';
import { authorize } from '../src/shared/middleware/authorize.js';
import { requireBranchScope } from '../src/shared/middleware/scope.js';
import { registerSchema } from '../src/modules/auth/auth.validation.js';
import { USER_ROLES } from '../src/shared/constants/orderStatus.js';

function runMiddleware(mw, req) {
  return new Promise((resolve) => {
    mw(req, {}, (err) => resolve(err || null));
  });
}

test('RBAC: public registration rejects ADMIN, STAFF, and BRANCH_MANAGER roles', () => {
  for (const role of ['ADMIN', 'STAFF', 'BRANCH_MANAGER']) {
    const parsed = registerSchema.safeParse({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      role,
    });
    assert.equal(parsed.success, false, `Role ${role} should be rejected on public signup`);
  }
});

test('RBAC: authorize middleware blocks unauthorized roles with 403', async () => {
  const mw = authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER);
  const err = await runMiddleware(mw, { user: { id: 'u1', role: USER_ROLES.CUSTOMER } });
  assert.ok(err);
  assert.equal(err.statusCode, 403);
});

test('RBAC: requireBranchScope blocks branch manager without assigned branch', async () => {
  const err = await runMiddleware(requireBranchScope, {
    user: { id: 'm1', role: USER_ROLES.BRANCH_MANAGER, branch_id: null },
    params: {},
    query: {},
    body: {},
  });
  assert.ok(err);
  assert.equal(err.statusCode, 403);
});

test('RBAC: requireBranchScope blocks cross-branch access for branch manager', async () => {
  const err = await runMiddleware(requireBranchScope, {
    user: { id: 'm1', role: USER_ROLES.BRANCH_MANAGER, branch_id: 'branch-a' },
    params: { branchId: 'branch-b' },
    query: {},
    body: {},
  });
  assert.ok(err);
  assert.equal(err.statusCode, 403);
});

test('RBAC: requireBranchScope allows ADMIN global access', async () => {
  const req = {
    user: { id: 'a1', role: USER_ROLES.ADMIN, branch_id: null },
    params: { branchId: 'branch-b' },
    query: {},
    body: {},
  };
  const err = await runMiddleware(requireBranchScope, req);
  assert.equal(err, null);
  assert.equal(req.branchId, 'branch-b');
});
