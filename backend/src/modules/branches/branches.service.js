import { branchesRepository } from './branches.repository.js';
import { authRepository } from '../auth/auth.repository.js';
import { auditLogsService } from '../auditLogs/auditLogs.service.js';
import { AppError } from '../../shared/utils/AppError.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';
import {
  validateGeoJsonPolygon,
  doPolygonsOverlap,
  isPointInPolygon,
} from '../../shared/utils/geoUtils.js';

export const branchesService = {
  async listBranches(user, filters = {}) {
    if (user.role === USER_ROLES.BRANCH_MANAGER) {
      if (!user.branch_id) return [];
      const branch = await branchesRepository.findById(user.branch_id);
      return branch ? [branch] : [];
    }
    return branchesRepository.findAll(filters);
  },

  async getBranch(id, user) {
    const branch = await branchesRepository.findById(id);
    if (!branch) throw new AppError('Branch not found.', 404);
    if (user.role === USER_ROLES.BRANCH_MANAGER && user.branch_id !== branch.id) {
      throw new AppError('Forbidden: Cannot access another branch.', 403);
    }
    return branch;
  },

  async _validatePolygonAndOverlap(polygon, excludeBranchId = null) {
    const check = validateGeoJsonPolygon(polygon);
    if (!check.valid) {
      throw new AppError(check.error, 400);
    }

    const activeBranches = await branchesRepository.findActiveBranches();
    for (const existing of activeBranches) {
      if (excludeBranchId && existing.id === excludeBranchId) continue;
      if (doPolygonsOverlap(polygon, existing.service_polygon)) {
        throw new AppError(
          `Service area polygon overlaps with existing active branch "${existing.name}".`,
          409
        );
      }
    }
  },

  async createBranch(data, actor) {
    await this._validatePolygonAndOverlap(data.service_polygon);

    if (data.manager_id) {
      const mgr = await authRepository.findById(data.manager_id);
      if (!mgr || mgr.is_active === false) {
        throw new AppError('Selected branch manager account not found or inactive.', 400);
      }
    }

    const branch = await branchesRepository.create(data);
    await auditLogsService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'BRANCH_CREATED',
      entityType: 'BRANCH',
      entityId: branch.id,
      branchId: branch.id,
      metadata: { name: branch.name },
    });
    return branch;
  },

  async updateBranch(id, data, actor) {
    const existing = await branchesRepository.findById(id);
    if (!existing) throw new AppError('Branch not found.', 404);

    if (data.service_polygon) {
      await this._validatePolygonAndOverlap(data.service_polygon, id);
    }

    const updated = await branchesRepository.update(id, data);
    await auditLogsService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'BRANCH_UPDATED',
      entityType: 'BRANCH',
      entityId: id,
      branchId: id,
      metadata: { fields: Object.keys(data) },
    });
    return updated;
  },

  async assignManager(branchId, managerId, actor) {
    if (managerId) {
      const mgr = await authRepository.findById(managerId);
      if (!mgr || mgr.is_active === false) {
        throw new AppError('Target manager user not found or inactive.', 404);
      }
      if (mgr.role === USER_ROLES.ADMIN) {
        throw new AppError('System Admin cannot be assigned as a Branch Manager.', 400);
      }
    }

    const updated = await branchesRepository.assignManager(branchId, managerId);
    if (!updated) throw new AppError('Branch not found.', 404);

    await auditLogsService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'BRANCH_MANAGER_ASSIGNED',
      entityType: 'BRANCH',
      entityId: branchId,
      branchId,
      metadata: { manager_id: managerId },
    });
    return updated;
  },

  async findBranchForCoordinates(lat, lng) {
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      throw new AppError('Valid latitude and longitude are required.', 400);
    }

    const activeBranches = await branchesRepository.findActiveBranches();
    for (const branch of activeBranches) {
      if (isPointInPolygon(latitude, longitude, branch.service_polygon)) {
        return branch;
      }
    }
    return null;
  },
};
