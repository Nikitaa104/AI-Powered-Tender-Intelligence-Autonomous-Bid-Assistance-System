import * as scraperService from '../scraper/scraperService.js';

export const scrapeTender = async (req, res, next) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      const error = new Error('URL is required');
      error.statusCode = 400;
      throw error;
    }

    const tender = await scraperService.scrapeTenderUrl(url);
    res.status(200).json({ success: true, data: tender });
  } catch (error) {
    next(error);
  }
};
