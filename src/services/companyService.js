import prisma from '../config/prisma.js';

export const createOrUpdateCompany = async (userId, companyData) => {
  // Check if user already has a company
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: true },
  });

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  let company;

  if (user.companyId) {
    // Update existing company
    company = await prisma.company.update({
      where: { id: user.companyId },
      data: companyData,
    });
  } else {
    // Create new company and link to user
    company = await prisma.company.create({
      data: {
        ...companyData,
        user: {
          connect: { id: userId },
        },
      },
    });
  }

  return company;
};

export const getCompanyById = async (companyId) => {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  return company;
};
