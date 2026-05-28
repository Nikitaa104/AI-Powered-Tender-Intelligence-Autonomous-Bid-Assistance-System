import prisma from '../config/prisma.js';

export const createTender = async (tenderData) => {
  const tender = await prisma.tender.create({
    data: tenderData,
  });
  return tender;
};

export const getAllTenders = async () => {
  const tenders = await prisma.tender.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return tenders;
};

export const getTenderById = async (id) => {
  const tender = await prisma.tender.findUnique({
    where: { id },
  });

  if (!tender) {
    const error = new Error('Tender not found');
    error.statusCode = 404;
    throw error;
  }

  return tender;
};
