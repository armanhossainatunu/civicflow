import { z } from "zod";

export const SendChatMessageZodSchema = z.object({
	body: z.object({
		message: z.string().trim().min(1, "Message cannot be empty"),
		complaintId: z.string().uuid("Invalid complaint ID"),
	}),
});
