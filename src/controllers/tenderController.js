import * as tenderService from '../services/tenderService.js';

export const createTender = async (req, res, next) => {
  try {
    const tenderData = req.body;
    
    if (!tenderData.tenderReferenceNumber || !tenderData.title) {
      const error = new Error('Tender reference number and title are required');
      error.statusCode = 400;
      throw error;
    }

    const tender = await tenderService.createTender(tenderData);
    res.status(201).json({ success: true, data: tender });
  } catch (error) {
    next(error);
  }
};

export const getAllTenders = async (req, res, next) => {
  try {
    const tenders = await tenderService.getAllTenders();
    res.status(200).json({ success: true, data: tenders });
  } catch (error) {
    next(error);
  }
};

export const getTenderById = async (req, res, next) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const tender = await tenderService.getTenderById(tenderId);
    res.status(200).json({ success: true, data: tender });
  } catch (error) {
    next(error);
  }
};
