import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { env } from '../../config/env.js';

export const uploadsRouter = Router();

const signSchema = z.object({
  purpose: z.enum(['property_photo', 'student_id', 'owner_qr']),
  filename: z.string().min(1),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});

uploadsRouter.post('/uploads/sign', requireAuth, validateBody(signSchema), async (req, res) => {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new AppError(503, 'FEATURE_DISABLED', 'Photo upload is not set up');
  }
  const { purpose, filename } = req.body as z.infer<typeof signSchema>;
  const userId = req.user!.id;
  const folderMap = {
    property_photo: `grahashala/users/${userId}/property-photos`,
    student_id: `grahashala/private/users/${userId}/student-id`,
    owner_qr: `grahashala/private/users/${userId}/owner-qr`,
  } as const;
  const folder = folderMap[purpose];
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${folder}/${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  res.json({
    data: {
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      timestamp,
      folder,
      publicId,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      accessMode: purpose === 'property_photo' ? 'public' : 'authenticated',
    },
  });
});