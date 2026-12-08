import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from './env';
import { logger } from './logger';

let io: SocketIOServer | null = null;
let stateProvider: (() => Promise<unknown>) | null = null;

/** Registers a callback used to send the latest persisted auction state on connect/reconnect. */
export function registerAuctionStateProvider(provider: () => Promise<unknown>): void {
  stateProvider = provider;
}

export function createSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  const syncStateToSocket = async (socket: Socket) => {
    if (!stateProvider) return;
    try {
      const snapshot = await stateProvider();
      socket.emit('auction:state', snapshot);
    } catch (err) {
      logger.warn(`Failed to sync auction state to socket ${socket.id}`, err);
    }
  };

  io.on('connection', (socket: Socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('join:admin', async () => {
      socket.join('admin');
      logger.debug(`Socket ${socket.id} joined admin room`);
      await syncStateToSocket(socket);
    });

    socket.on('join:display', async () => {
      socket.join('display');
      logger.debug(`Socket ${socket.id} joined display room`);
      await syncStateToSocket(socket);
    });

    socket.on('auction:request-state', async () => {
      await syncStateToSocket(socket);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} – ${reason}`);
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
}

/** Broadcasts an auction event to all connected admin and projector clients. */
export function emitAuctionEvent(event: string, payload: unknown): void {
  if (!io) return;
  io.emit(event, payload);
}

/** Retrieve the Socket.IO instance from anywhere in the app */
export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.IO server not initialized');
  return io;
}
