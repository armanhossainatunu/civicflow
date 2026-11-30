import {
  SystemMessage,
  HumanMessage,
} from "@langchain/core/messages";
import { OpenRouteChatModels } from "../lib/llm";
import { CIVICFLOW_SYSTEM_PROMPT } from "./prompts";


const main = async () => {
  const response = await OpenRouteChatModels.invoke([
    new SystemMessage(CIVICFLOW_SYSTEM_PROMPT),
    new HumanMessage(
      "When users ask about complaint status",
    ),
  ]);

  console.log("CivicFlow AI:", response.text);
};

main();