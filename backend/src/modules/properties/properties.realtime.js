import { emitToProperty } from '../../lib/realtime.js';
import { recomputeProperty as baseRecomputeProperty } from './properties.service.js';

export async function recomputeProperty(propertyId) {
  await baseRecomputeProperty(propertyId);
  emitToProperty(String(propertyId), 'bed:updated', { propertyId: String(propertyId) });
}

