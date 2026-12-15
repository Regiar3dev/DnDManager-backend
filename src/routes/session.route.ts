import express from 'express';
import { requireCampaignRole, requireCampaignMember } from '../middleware/campaignRole.middleware';
import SessionController from '../controllers/session.controller';
import authMiddleware from '../middleware/auth.middleware';
import validationMiddleware from '../middleware/validation.middleware';
import { SessionSchema } from '../schemas/Session.schema';
import { SessionNoteSchema } from '../schemas/Session.schema';
import SessionPlanningController from '../controllers/sessionPlanning.controller';
import NpcDialogueController from '../controllers/npcDialogue.controller';
import {
  ProposalSchema, VoteSchema, ConfirmDateSchema, RescheduleSchema, CarryNotesSchema,
  NpcDialogueSchema, SaveDialogueSchema,
} from '../schemas/SessionPlanning.schema';
import userContextMiddleware from '../middleware/userContext.middleware';

const router = express.Router();

router.get('/', (req, res) => {
  res.send('Campaign route is working');
});

router.use(authMiddleware);
router.use(userContextMiddleware);

//Fetchear, unirse y salir de sesiones
router.get('/:sessionId', validationMiddleware(SessionSchema), SessionController.getSessionById);
router.post('/:sessionId/join', requireCampaignRole('Player'), SessionController.joinSession);
router.post('/:sessionId/leave', requireCampaignRole('Player'), SessionController.leaveSession);

// Gestionar el estado de la sesión
router.post('/:sessionId/start', requireCampaignRole('DM'), SessionController.startSession);
router.post('/:sessionId/pause', requireCampaignRole('DM'), SessionController.pauseSession);
router.post('/:sessionId/resume', requireCampaignRole('DM'), SessionController.resumeSession);
router.post('/:sessionId/end', requireCampaignRole('DM'), SessionController.endSession);

// Actualizar notas y eventos de la sesión
router.put('/:sessionId/note', requireCampaignRole('DM'),validationMiddleware(SessionNoteSchema), SessionController.addNoteToSession);
// Planificación de fechas (CU-004-001)
router.get('/:sessionId/proposals', requireCampaignMember, SessionPlanningController.getProposals);
router.post('/:sessionId/proposals', requireCampaignRole('DM'), validationMiddleware(ProposalSchema), SessionPlanningController.addProposal);
router.delete('/:sessionId/proposals/:proposalId', requireCampaignRole('DM'), SessionPlanningController.removeProposal);
router.post('/:sessionId/proposals/:proposalId/vote', requireCampaignRole('Player'), validationMiddleware(VoteSchema), SessionPlanningController.vote);
router.post('/:sessionId/confirm-date', requireCampaignRole('DM'), validationMiddleware(ConfirmDateSchema), SessionPlanningController.confirmDate);
router.patch('/:sessionId/reschedule', requireCampaignRole('DM'), validationMiddleware(RescheduleSchema), SessionPlanningController.reschedule);
router.post('/:sessionId/carry-notes', requireCampaignRole('DM'), validationMiddleware(CarryNotesSchema), SessionPlanningController.carryNotes);

// Diálogo de NPC y bitácora (CU-007-001)
router.post('/:sessionId/npc-dialogue', requireCampaignRole('DM'), validationMiddleware(NpcDialogueSchema), NpcDialogueController.generate);
router.post('/:sessionId/log', requireCampaignRole('DM'), validationMiddleware(SaveDialogueSchema), NpcDialogueController.save);
router.get('/:sessionId/log', requireCampaignRole('DM'), NpcDialogueController.list);

// router.post('/:sessionId/event', requireCampaignRole('DM'), (req, res) => {});

export default router;
