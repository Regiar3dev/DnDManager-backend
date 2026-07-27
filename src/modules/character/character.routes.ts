import express from 'express';
import validationMiddleware from '../../shared/middleware/validation.middleware';
import authMiddleware from '../../shared/middleware/auth.middleware';
import { CharacterUpdateSchema, CharacterCreateSchema } from './character.schema';
import userContextMiddleware from '../../shared/middleware/userContext.middleware';
import CharacterController from './character.controller';

const router = express.Router();

router.get('/', (req, res) => {
  res.send('Character route is working');
});

router.use(authMiddleware);
router.use(userContextMiddleware);

// Fetchear detalles de un personaje y personajes del usuario
router.get('/:characterId', validationMiddleware(CharacterCreateSchema), CharacterController.getCharacterDetails);
router.get('/', CharacterController.getCharactersByPlayer);

// Actualizar y eliminar personajes
router.put('/:characterId', validationMiddleware(CharacterUpdateSchema), CharacterController.updateCharacter);
router.delete('/:characterId', CharacterController.deleteCharacter);

export default router;
