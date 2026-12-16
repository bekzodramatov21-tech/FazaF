import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase, isMongoConnected } from './config/db';
import { getAIProviderStatus } from './services/ai.service';
import documentsRoutes from './routes/documents.routes';
import presentationsRoutes from './routes/presentations.routes';
import examsRoutes from './routes/exams.routes';
import notesRoutes from './routes/notes.routes';
import tutorRoutes from './routes/tutor.routes';
import plannerRoutes from './routes/planner.routes';
import modulesRoutes from './routes/modules.routes';
import authRoutes from './routes/auth.routes';
import assistantRoutes from './routes/assistant.routes';
import { attachUserMiddleware } from './middleware/auth.middleware';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use('/api', attachUserMiddleware);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FazaF API',
    database: isMongoConnected() ? 'mongodb' : 'local-fallback',
    ai: getAIProviderStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/presentations', presentationsRoutes);
app.use('/api/exams', examsRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/tutor', tutorRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api', modulesRoutes);

async function bootstrap() {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`[FazaF API] Server http://localhost:${PORT} da ishga tushdi`);
  });
}

bootstrap().catch((err) => {
  console.error('[FazaF API] Ishga tushirishda xatolik:', err);
  process.exit(1);
});
