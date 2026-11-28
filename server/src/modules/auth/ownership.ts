import { AppError } from '../../middlewares/errorHandler.js';

export function assertOwnership(actorId: string, resourceOwnerId: string, message = 'You do not own this resource') {
  if (actorId !== resourceOwnerId) {
    throw new AppError(403, 'FORBIDDEN', message);
  }
}