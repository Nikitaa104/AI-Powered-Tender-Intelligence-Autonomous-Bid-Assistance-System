import express from 'express';
import { getRecommendationsForCompany, generateRecommendationForTender } from '../controllers/recommendationController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.get('/:companyId', protect, getRecommendationsForCompany);
router.post('/:companyId/generate', protect, generateRecommendationForTender);

export default router;
