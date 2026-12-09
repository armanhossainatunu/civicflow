import z from "zod";

export const SendChatMessageZodSchema = z.object({
  message: z.string().min(1, "Message cannot be empty"),
  complaintId: z.string().uuid("Invalid complaint ID"),
  
});
