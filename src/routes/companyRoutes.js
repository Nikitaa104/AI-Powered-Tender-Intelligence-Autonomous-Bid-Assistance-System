import express from 'express';
import { createOrUpdateCompany, getCompany } from '../controllers/companyController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createOrUpdateCompany);
router.get('/:id', protect, getCompany);

export default router;
