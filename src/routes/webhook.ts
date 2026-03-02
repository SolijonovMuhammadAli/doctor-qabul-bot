import { Router } from 'express';
import { handleUpdate } from '../bot/handler';

const router = Router();

router.post('/webhook', handleUpdate);

export default router;
