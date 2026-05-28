import express from 'express';
import { scrapeTender } from '../controllers/scraperController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, scrapeTender);

export default router;
