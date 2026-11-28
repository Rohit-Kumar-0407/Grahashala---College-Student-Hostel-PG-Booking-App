import { z } from 'zod';

export const collegeSchema = z.object({
  name: z.string().trim().min(2).max(200),
  shortName: z.string().trim().max(50).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100).optional(),
  aliases: z.array(z.string().trim().min(1)).default([]),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
});

export const collegeSearchSchema = z.object({
  q: z.string().trim().optional(),
  city: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CollegeInput = z.infer<typeof collegeSchema>;