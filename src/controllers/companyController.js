import * as companyService from '../services/companyService.js';

export const createOrUpdateCompany = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const companyData = req.body;
    
    // Simple validation
    if (!companyData.companyName) {
      const error = new Error('Company name is required');
      error.statusCode = 400;
      throw error;
    }

    const company = await companyService.createOrUpdateCompany(userId, companyData);
    res.status(200).json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

export const getCompany = async (req, res, next) => {
  try {
    const companyId = parseInt(req.params.id, 10);
    const company = await companyService.getCompanyById(companyId);
    
    res.status(200).json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};
