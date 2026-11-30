import config from "../config";
import { Embeddings, type EmbeddingsParams } from "@langchain/core/embeddings";
import { RunnableLambda } from "@langchain/core/runnables";
import { ChatOpenAI } from "@langchain/openai";


const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

const fallbackChatModels = config.open_route_fallback_chat_model;

export const OpenRouteChatModels = new ChatOpenAI({
  model: config.open_route_chat_model,
  apiKey: config.open_route_api_key,
  temperature: 0.2,

  modelKwargs: {
    models: [config.open_route_chat_model, fallbackChatModels],
  },

  configuration: {
    baseURL: OPENROUTER_BASE_URL,
    defaultHeaders: {
      "HTTP-Referer": config.frontend_url ?? "http://localhost:3000",
      "X-Title": "CivicFlow",
    },
  },
});

export const chatModel = RunnableLambda.from(async (input: string, options) => {
  try {
    return await OpenRouteChatModels.invoke(input, options);
  } catch (error) {
    console.error("Error invoking OpenRouteChatModels:", error);
    throw error;
  }
}).withRetry({ stopAfterAttempt: 3 });

interface TOpenRouterEmbeddingResponse {
  data: {
    index: number;
    embedding: number[];
  }[];
}

class OpenRouterEmbedding extends Embeddings {
  private readonly model: string;
  private readonly apiKey: string;

  constructor(model: string, apiKey: string, params: EmbeddingsParams = {}) {
    super(params);
    this.model = model;
    this.apiKey = apiKey;
  }

  private async embed(input: string[]) {
    const response = await fetch(`${OPENROUTER_BASE_URL}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        input,
        encoding_format: "float",
      }),
    });
    if (!response.ok) {
      throw new Error(
        `Failed to fetch embeddings: ${response.status} ${response.statusText}`,
      );
    }

    const result = (await response.json()) as TOpenRouterEmbeddingResponse;
    return result.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);
  }
  async embedDocuments(text: string[]): Promise<number[][]> {
    return this.caller.call(() => this.embed(text));
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.caller.call(() => this.embed([text]));
    if (!vector) {
      throw new Error("OpenRouter returned no embedding for the query");
    }
    return vector;
  }
}

export const embeddingModel = new OpenRouterEmbedding(
  config.open_route_embed_model,
  config.open_route_api_key,
  { maxRetries: 3 },
);
