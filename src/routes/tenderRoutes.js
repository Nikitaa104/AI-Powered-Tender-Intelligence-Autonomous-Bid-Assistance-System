import express from 'express';
import { createTender, getAllTenders, getTenderById } from '../controllers/tenderController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createTender);
router.get('/', protect, getAllTenders);
router.get('/:id', protect, getTenderById);

export default router;
