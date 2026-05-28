import * as authService from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      const error = new Error('Please add all fields');
      error.statusCode = 400;
      throw error;
    }

    const userData = await authService.registerUser(name, email, password);
    res.status(201).json({ success: true, data: userData });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const error = new Error('Please add email and password');
      error.statusCode = 400;
      throw error;
    }

    const userData = await authService.loginUser(email, password);
    res.status(200).json({ success: true, data: userData });
  } catch (error) {
    next(error);
  }
};
