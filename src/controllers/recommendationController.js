import * as recommendationEngine from '../ai/recommendationEngine.js';
import prisma from '../config/prisma.js';

export const getRecommendationsForCompany = async (req, res, next) => {
  try {
    const companyId = parseInt(req.params.companyId, 10);
    
    // Validate if the requesting user owns the company
    if (req.user.role !== 'ADMIN') {
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (user.companyId !== companyId) {
        return res.status(403).json({ success: false, error: 'Not authorized to view these recommendations' });
      }
    }

    // Fetch existing recommendations from DB
    const recommendations = await prisma.recommendation.findMany({
      where: { companyId },
      include: { tender: true },
      orderBy: { winProbability: 'desc' }
    });

    res.status(200).json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
};

export const generateRecommendationForTender = async (req, res, next) => {
  try {
    const companyId = parseInt(req.params.companyId, 10);
    const tenderId = parseInt(req.body.tenderId, 10);

    if (!tenderId) {
      const error = new Error('Tender ID is required');
      error.statusCode = 400;
      throw error;
    }

    const result = await recommendationEngine.generateRecommendation(companyId, tenderId);
    
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
