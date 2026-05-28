import prisma from '../config/prisma.js';
import { analyzeWithGroq } from './groqService.js';

export const generateRecommendation = async (companyId, tenderId) => {
  // Fetch company
  const company = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!company) throw new Error('Company not found');

  // Fetch tender
  const tender = await prisma.tender.findUnique({
    where: { id: tenderId },
  });

  if (!tender) throw new Error('Tender not found');

  // Prepare prompt for Groq
  const prompt = `
    Analyze the eligibility and provide a recommendation for the following Company to apply for the given Tender.

    COMPANY PROFILE:
    - Name: ${company.companyName}
    - Industry: ${company.industryType || 'N/A'}
    - Turnover: $${company.turnover || 'N/A'}
    - Experience: ${company.experienceYears || 'N/A'} years
    - Certifications: ${company.certifications.join(', ') || 'None'}
    - Skills: ${company.skills.join(', ') || 'None'}
    - Past Projects: ${company.pastProjects.join(', ') || 'None'}

    TENDER DETAILS:
    - Title: ${tender.title}
    - Category: ${tender.tenderCategory || 'N/A'}
    - Budget: $${tender.estimatedBudget || 'N/A'}
    - Key Requirements: ${tender.keyRequirements?.join(', ') || 'N/A'}
    
    Please provide your analysis in the following JSON format ONLY, do not include any markdown formatting like \`\`\`json:
    {
      "eligibilityScore": (number from 0 to 100),
      "matchedCriteria": ["list", "of", "matches"],
      "missingRequirements": ["list", "of", "missing"],
      "complianceScore": (number from 0 to 100),
      "shouldApply": (boolean),
      "winProbability": (number from 0 to 100),
      "roiEstimation": (number),
      "riskScore": (number from 0 to 100),
      "recommendationReason": "detailed explanation",
      "aiSummary": "summary of tender"
    }
  `;

  const systemMessage = "You are an expert Tender Analyst AI. Always output raw JSON strictly matching the requested format.";
  
  const aiResponseText = await analyzeWithGroq(prompt, systemMessage);
  
  let aiAnalysis;
  try {
    // Basic cleanup in case LLM adds markdown
    const cleanedText = aiResponseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
    aiAnalysis = JSON.parse(cleanedText);
  } catch (error) {
    console.error("Failed to parse AI JSON:", aiResponseText);
    throw new Error('AI produced invalid JSON output');
  }

  // Update Tender with AI Summary if it was empty
  if (!tender.aiSummary && aiAnalysis.aiSummary) {
    await prisma.tender.update({
      where: { id: tender.id },
      data: { aiSummary: aiAnalysis.aiSummary }
    });
  }

  // Save Eligibility Analysis
  const eligibilityAnalysis = await prisma.eligibilityAnalysis.create({
    data: {
      tenderId,
      companyId,
      eligibilityScore: aiAnalysis.eligibilityScore || 0,
      matchedCriteria: aiAnalysis.matchedCriteria || [],
      missingRequirements: aiAnalysis.missingRequirements || [],
      complianceScore: aiAnalysis.complianceScore || 0,
      aiReasoning: aiAnalysis.recommendationReason
    }
  });

  // Save Recommendation
  const recommendation = await prisma.recommendation.create({
    data: {
      tenderId,
      companyId,
      recommendationStatus: aiAnalysis.shouldApply ? "RECOMMENDED" : "NOT_RECOMMENDED",
      shouldApply: aiAnalysis.shouldApply || false,
      winProbability: aiAnalysis.winProbability || 0,
      roiEstimation: aiAnalysis.roiEstimation || 0,
      riskScore: aiAnalysis.riskScore || 0,
      recommendationReason: aiAnalysis.recommendationReason
    }
  });

  return { eligibilityAnalysis, recommendation };
};
