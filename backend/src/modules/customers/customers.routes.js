import { Router } from 'express';
import { customersController } from './customers.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { validate } from '../../shared/middleware/validate.js';
import { createAddressSchema } from './customers.validation.js';

const router = Router();

router.use(authenticate);

router.get('/addresses', customersController.listAddresses);
router.post('/addresses', validate(createAddressSchema), customersController.createAddress);
router.delete('/addresses/:id', customersController.deleteAddress);

export default router;
