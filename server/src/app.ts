import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { logger } from './config/logger';
import { errorHandler } from './middlewares/errorHandler';
import { notFound } from './middlewares/notFound';
import { STORAGE_ROOT } from './services/uploadService';
import healthRouter from './routes/health';
import playersRouter from './routes/players';
import teamsRouter from './routes/teams';
import auctionRouter from './routes/auction';
import settingsRouter from './routes/settings';
import dashboardRouter from './routes/dashboard';
import authRouter from './routes/auth';
import { requireDatabase } from './middlewares/requireDatabase';

const app: Application = express();

// ── Security & basics ───────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// ── HTTP logging ─────────────────────────────────────────────────────────────
app.use(
  morgan('combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
  })
);

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static storage (uploaded images) ─────────────────────────────────────────
app.use('/storage', express.static(STORAGE_ROOT));

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/auction', requireDatabase, auctionRouter);
app.use('/api/players', requireDatabase, playersRouter);
app.use('/api/teams', requireDatabase, teamsRouter);
app.use('/api/dashboard', requireDatabase, dashboardRouter);
app.use('/api/settings', requireDatabase, settingsRouter);

// ── 404 & error handler ───────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
