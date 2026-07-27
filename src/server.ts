import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { connectDB } from './shared/config/database';

// Initialize Firebase Admin
import './shared/config/firebase.config';

import authRouter from './modules/auth/auth.routes';
import campaignRouter from './modules/campaign/campaign.routes';
import sessionRouter from './modules/session/session.routes';
import characterRouter from './modules/character/character.routes';

const app = express();

app.use(express.json());
app.use(cors());

connectDB();

const PORT = process.env.PORT || 3000;

app.get('/ping', (req, res) => {
  res.status(200).send('DnDManager Backend is running');
});

app.use('/api/auth', authRouter);
app.use('/api/campaigns', campaignRouter);
app.use('/api/sessions', sessionRouter);
app.use('/api/characters', characterRouter);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

