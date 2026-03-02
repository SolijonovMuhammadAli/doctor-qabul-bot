import express from 'express';
import webhookRouter from './routes/webhook';

const app = express();

app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/', webhookRouter);

export default app;
