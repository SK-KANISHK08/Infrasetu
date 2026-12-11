import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import authRoutes from './routes/auth.routes';
import departmentRoutes from './routes/department.routes';
import projectRoutes from './routes/project.routes';
import gisRoutes from './routes/gis.routes';
import landRoutes from './routes/land.routes';
import financeRoutes from './routes/finance.routes';
import fieldRoutes from './routes/field.routes';
import aiRoutes from './routes/ai.routes';
import reportRoutes from './routes/report.routes';
import { authenticate } from './middleware/auth.middleware';
import { requirePermission } from './middleware/rbac.middleware';
import { getAuditLogs } from './controllers/audit.controller';

const app = express();

// Security & Parsing Middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploaded files (authenticated access in production; served here for demo preview)
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// System Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'InfraSetu Backend API',
    status: 'OPERATIONAL',
    timestamp: new Date().toISOString(),
  });
});

// Core Domain API Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/gis', gisRoutes);
app.use('/api/land', landRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/field', fieldRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/reports', reportRoutes);
app.get('/api/audit-logs', authenticate, requirePermission('audit:view'), getAuditLogs);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

export default app;