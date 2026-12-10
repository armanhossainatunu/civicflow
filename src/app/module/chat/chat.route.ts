import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { chatController } from "./chat.controller";
import { SendChatMessageZodSchema } from "./chat.validation";

const router = Router();

router.post(
	"/",
	auth(Role.CITIZEN),
	validateRequest(SendChatMessageZodSchema),
	chatController.sendMessage,
);

export const chatRouter = router;
