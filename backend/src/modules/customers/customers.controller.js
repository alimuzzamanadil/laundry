import { customersRepository } from './customers.repository.js';
import { AppError } from '../../shared/utils/AppError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const customersController = {
  listAddresses: asyncHandler(async (req, res) => {
    const addresses = await customersRepository.findAddressesByUserId(req.user.id);
    res.status(200).json({ success: true, data: addresses });
  }),

  createAddress: asyncHandler(async (req, res) => {
    const address = await customersRepository.createAddress(req.user.id, req.body);
    res.status(201).json({ success: true, data: address });
  }),

  deleteAddress: asyncHandler(async (req, res) => {
    const deleted = await customersRepository.deleteAddress(req.params.id, req.user.id);
    if (!deleted) throw new AppError('Address not found.', 404);
    res.status(200).json({ success: true, message: 'Address removed.' });
  }),
};
