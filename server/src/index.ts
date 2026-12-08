import 'dotenv/config';
import 'express-async-errors';
import http from 'http';
import app from './app';
import { connectDatabase } from './config/database';
import { createSocketServer, registerAuctionStateProvider } from './config/socket';
import { logger } from './config/logger';
import { env } from './config/env';
import { seedInitialTeams } from './services/teamService';
import { migrateLegacyPlayers } from './services/playerService';
import { getAuctionState } from './services/auctionService';
import { ensureStorageDirs } from './services/uploadService';

async function bootstrap(): Promise<void> {
  try {
    // Ensure local storage directories exist
    ensureStorageDirs();

    // Connect to MongoDB
    await connectDatabase();

    // Migrate any legacy player documents (category -> playerRole, playerNumber -> serialNumber)
    await migrateLegacyPlayers();

    // Seed 8 initial configurable teams if collection is empty
    await seedInitialTeams();

    // Create HTTP server
    const httpServer = http.createServer(app);

    // Attach Socket.IO and register state provider for projector/admin reconnection recovery
    registerAuctionStateProvider(getAuctionState);
    createSocketServer(httpServer);

    // Start listening
    httpServer.listen(env.PORT, () => {
      logger.info(`🏏 Cricket Auction API running on port ${env.PORT} [${env.NODE_ENV}]`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received – shutting down gracefully`);
      httpServer.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

bootstrap();
