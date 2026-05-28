import axios from 'axios';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import prisma from '../config/prisma.js';

// Basic heuristic to check if a page might be an SPA/dynamic
const isDynamicPage = (url) => {
  // In a real scenario, this could be a list of known domains, or we just try Cheerio first
  // For demonstration, we'll assume certain domains or routes are dynamic
  return url.includes('spa') || url.includes('react') || url.includes('angular');
};

export const scrapeTenderUrl = async (url) => {
  let title, deadline, budget, category, pdfLinks = [];
  
  try {
    if (isDynamicPage(url)) {
      // Use Puppeteer for dynamic pages
      const browser = await puppeteer.launch({ headless: 'new' });
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: 'networkidle2' });
      
      const content = await page.content();
      const $ = cheerio.load(content);
      
      title = $('h1').first().text().trim() || $('title').text().trim();
      deadline = $('.deadline, .submission-date').text().trim() || null;
      budget = $('.budget, .estimated-cost').text().trim() || null;
      category = $('.category, .industry').text().trim() || 'General';
      
      $('a[href$=".pdf"]').each((i, el) => {
        pdfLinks.push($(el).attr('href'));
      });
      
      await browser.close();
    } else {
      // Use Axios + Cheerio for static pages
      const { data } = await axios.get(url);
      const $ = cheerio.load(data);
      
      title = $('h1').first().text().trim() || $('title').text().trim();
      deadline = $('.deadline, .submission-date').text().trim() || null;
      budget = $('.budget, .estimated-cost').text().trim() || null;
      category = $('.category, .industry').text().trim() || 'General';
      
      $('a[href$=".pdf"]').each((i, el) => {
        let link = $(el).attr('href');
        // resolve relative links if needed
        if (link && !link.startsWith('http')) {
          const urlObj = new URL(url);
          link = `${urlObj.origin}${link.startsWith('/') ? '' : '/'}${link}`;
        }
        pdfLinks.push(link);
      });
    }

    // Clean up parsed data
    const parsedDeadline = deadline ? new Date(deadline) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Mock 30 days
    const parsedBudget = budget ? parseFloat(budget.replace(/[^0-9.-]+/g,"")) : 0;
    
    // Create tender reference number
    const tenderReferenceNumber = `TENDER-${Date.now()}`;

    // Store in DB
    const tender = await prisma.tender.create({
      data: {
        tenderReferenceNumber,
        title: title || 'Unknown Title',
        sourcePortal: url,
        tenderCategory: category,
        submissionDeadline: isNaN(parsedDeadline) ? null : parsedDeadline,
        estimatedBudget: isNaN(parsedBudget) ? null : parsedBudget,
        tenderPdfUrl: pdfLinks.length > 0 ? pdfLinks[0] : null,
      }
    });

    // Optionally store additional PDFs as Document records
    if (pdfLinks.length > 0) {
      await Promise.all(pdfLinks.map(link => 
        prisma.document.create({
          data: {
            tenderId: tender.id,
            documentType: 'PDF',
            fileUrl: link
          }
        })
      ));
    }

    return tender;
  } catch (error) {
    console.error('Scraping error:', error);
    const customError = new Error('Failed to scrape the URL');
    customError.statusCode = 500;
    throw customError;
  }
};
