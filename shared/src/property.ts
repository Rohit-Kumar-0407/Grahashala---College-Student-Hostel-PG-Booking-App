import { z } from 'zod';

export const propertyTypeSchema = z.enum(['pg', 'hostel', 'flat']);
export const propertyCategorySchema = z.enum(['boys', 'girls', 'coliving']);
export const listingStatusSchema = z.enum(['draft', 'pending_review', 'published', 'rejected', 'unpublished']);

export const propertyDraftSchema = z.object({
  type: propertyTypeSchema.optional(),
  category: propertyCategorySchema.optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(5000).optional(),
  city: z.string().trim().max(100).optional(),
  locality: z.string().trim().max(200).optional(),
  landmark: z.string().trim().max(200).optional(),
  address: z.string().trim().max(500).optional(),
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  availableFrom: z.string().optional(),
  foodIncluded: z.boolean().optional(),
  meals: z.array(z.string()).optional(),
  foodType: z.enum(['veg', 'non_veg', 'both']).optional(),
  gateClosingTime: z.string().optional(),
  minStayMonths: z.coerce.number().int().min(1).max(24).optional(),
  houseRules: z.array(z.string().trim().max(200)).optional(),
  services: z.array(z.string()).optional(),
  amenities: z.array(z.string()).optional(),
  parking: z.enum(['bike', 'car', 'both', 'none']).optional(),
  customFacilities: z.array(z.string().trim().max(100)).optional(),
  photos: z.array(z.string()).optional(),
  payeeUpiId: z.string().trim().max(100).optional(),
  payeeName: z.string().trim().max(100).optional(),
  bookingAmount: z.coerce.number().int().min(0).optional(),
});

export type PropertyDraftInput = z.infer<typeof propertyDraftSchema>;