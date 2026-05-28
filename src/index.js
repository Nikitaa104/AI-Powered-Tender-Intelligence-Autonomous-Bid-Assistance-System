import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import 'dotenv/config';
import errorHandler from './middleware/errorHandler.js';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import tenderRoutes from './routes/tenderRoutes.js';
import scraperRoutes from './routes/scraperRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';


const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/tenders', tenderRoutes);
app.use('/api/scrape', scraperRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the AI Tender Intelligence Platform API' });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
