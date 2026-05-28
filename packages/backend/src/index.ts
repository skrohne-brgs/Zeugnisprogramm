import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { errorHandler } from './middleware/errorHandler';
import authRouter from './routes/auth';
import usersRouter from './routes/users';
import schuljahreRouter from './routes/schuljahre';
import klassenRouter from './routes/klassen';
import faecherRouter from './routes/faecher';
import lehrerRouter from './routes/lehrer';
import schuelerRouter from './routes/schueler';
import agsRouter from './routes/ags';
import notenRouter from './routes/noten';
import avsvRouter from './routes/avsv';
import textbausteineRouter from './routes/textbausteine';
import importExportRouter from './routes/importExport';
import dashboardRouter from './routes/dashboard';

const app = express();
const httpServer = createServer(app);

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const io = new SocketServer(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/schuljahre', schuljahreRouter);
app.use('/api/klassen', klassenRouter);
app.use('/api/faecher', faecherRouter);
app.use('/api/lehrer', lehrerRouter);
app.use('/api/schueler', schuelerRouter);
app.use('/api/ags', agsRouter);
app.use('/api/noten', notenRouter);
app.use('/api/avsv-konfig', avsvRouter);
app.use('/api/textbausteine', textbausteineRouter);
app.use('/api/import', importExportRouter);
app.use('/api/export', importExportRouter);
app.use('/api/dashboard', dashboardRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join:klasse', (klasseId: string) => {
    socket.join(`klasse:${klasseId}`);
  });

  socket.on('leave:klasse', (klasseId: string) => {
    socket.leave(`klasse:${klasseId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.use(errorHandler);

const PORT = parseInt(process.env.PORT || '3000', 10);
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Frontend URL: ${FRONTEND_URL}`);
});

export default app;
