import { AppError } from '../utils/AppError.js';
import { USER_ROLES } from '../constants/orderStatus.js';

/**
 * Ensures BRANCH_MANAGER and STAFF are bound to an assigned branch
 * and prevents cross-branch parameter spoofing.
 */
export const requireBranchScope = (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  if (req.user.role === USER_ROLES.ADMIN) {
    req.branchId = req.params.branchId || req.query.branch_id || null;
    return next();
  }

  if (!req.user.branch_id) {
    return next(new AppError('No branch is assigned to your account.', 403));
  }

  const requestedBranch = req.params.branchId || req.body?.branch_id || req.query?.branch_id;
  if (requestedBranch && requestedBranch !== req.user.branch_id) {
    return next(new AppError('Forbidden: Cannot access another branch.', 403));
  }

  req.branchId = req.user.branch_id;
  next();
};
