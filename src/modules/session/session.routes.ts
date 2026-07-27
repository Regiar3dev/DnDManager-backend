import express from 'express';
import { requireCampaignRole } from '../../shared/middleware/campaignRole.middleware';
import SessionController from './session.controller';
import authMiddleware from '../../shared/middleware/auth.middleware';
import validationMiddleware from '../../shared/middleware/validation.middleware';
import { SessionSchema, SessionNoteSchema } from './session.schema';
import userContextMiddleware from '../../shared/middleware/userContext.middleware';

const router = express.Router();

router.get('/', (req, res) => {
  res.send('Session route is working');
});

router.use(authMiddleware);
router.use(userContextMiddleware);

// Fetchear, unirse y salir de sesiones
router.get('/:sessionId', validationMiddleware(SessionSchema), SessionController.getSessionById);
router.post('/:sessionId/join', requireCampaignRole('Player'), SessionController.joinSession);
router.post('/:sessionId/leave', requireCampaignRole('Player'), SessionController.leaveSession);

// Gestionar el estado de la sesión
router.post('/:sessionId/start', requireCampaignRole('DM'), SessionController.startSession);
router.post('/:sessionId/pause', requireCampaignRole('DM'), SessionController.pauseSession);
router.post('/:sessionId/end', requireCampaignRole('DM'), SessionController.endSession);

// Actualizar notas y eventos de la sesión
router.put('/:sessionId/note', requireCampaignRole('DM'), validationMiddleware(SessionNoteSchema), SessionController.addNoteToSession);
// router.post('/:sessionId/event', requireCampaignRole('DM'), (req, res) => {});

export default router;
