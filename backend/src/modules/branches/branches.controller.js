import { branchesService } from './branches.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const branchesController = {
  list: asyncHandler(async (req, res) => {
    const branches = await branchesService.listBranches(req.user, { status: req.query.status });
    res.status(200).json({ success: true, data: branches });
  }),

  getById: asyncHandler(async (req, res) => {
    const branch = await branchesService.getBranch(req.params.id, req.user);
    res.status(200).json({ success: true, data: branch });
  }),

  create: asyncHandler(async (req, res) => {
    const branch = await branchesService.createBranch(req.body, req.user);
    res.status(201).json({ success: true, data: branch });
  }),

  update: asyncHandler(async (req, res) => {
    const branch = await branchesService.updateBranch(req.params.id, req.body, req.user);
    res.status(200).json({ success: true, data: branch });
  }),

  assignManager: asyncHandler(async (req, res) => {
    const branch = await branchesService.assignManager(req.params.id, req.body.manager_id, req.user);
    res.status(200).json({ success: true, data: branch });
  }),

  checkCoverage: asyncHandler(async (req, res) => {
    const { lat, lng } = req.query;
    const branch = await branchesService.findBranchForCoordinates(lat, lng);
    if (!branch) {
      return res.status(200).json({
        success: true,
        covered: false,
        branch: null,
        message: 'Service is not yet available at this pickup location.',
      });
    }
    res.status(200).json({
      success: true,
      covered: true,
      branch: {
        id: branch.id,
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
      },
    });
  }),
};
