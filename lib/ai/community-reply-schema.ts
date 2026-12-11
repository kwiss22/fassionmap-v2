import { z } from 'zod';
export const communityReplyInputSchema=z.object({question:z.string().trim().min(1).max(700),context:z.string().trim().max(4000).default('')}).strict();
export const communityReplySchema=z.object({answer:z.string().trim().min(1).max(2000),needsVerification:z.boolean()}).strict();
