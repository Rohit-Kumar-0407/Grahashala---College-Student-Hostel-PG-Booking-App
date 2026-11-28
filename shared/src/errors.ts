export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_VERIFIED',
  'BED_UNAVAILABLE',
  'HOLD_EXPIRED',
  'DUPLICATE_UTR',
  'ACTIVE_BOOKING_EXISTS',
  'CATEGORY_MISMATCH',
  'FEATURE_DISABLED',
  'NOT_FOUND',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccessBody<T> {
  data: T;
  meta?: Record<string, unknown>;
}
