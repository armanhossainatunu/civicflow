import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import type { ISendChatMessagePayload } from "./chat.interface";
import { chatService } from "./chat.service";

const sendMessage = catchAsync(async (req: Request, res: Response) => {
	const userId = req.user?.userId;
	if (!userId) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Authentication required");
	}

	const result = await chatService.sendMessage(
		userId,
		req.body as ISendChatMessagePayload,
	);

	res.status(httpStatus.OK).json({
		success: true,
		message: "Chat response generated successfully",
		data: result,
	});
});

export const chatController = {
	sendMessage,
};
