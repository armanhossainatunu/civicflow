import pg from "pg";
import config from "../config";
import { PGVectorStore } from "@langchain/pgvector";
import { embeddingModel } from "./llm";

const vectorPool = new pg.Pool({
    connectionString: config.database_url,
    idleTimeoutMillis:10_000,
    keepAlive: true,

})

vectorPool.on("error", (err) => {
    console.error("Error connecting to the vector database:", err.message);
});

export const vectorStore = new PGVectorStore(embeddingModel, {
    pool: vectorPool,
    tableName: "problem_embeddings",
    columns: {
       idColumnName: "id",
        vectorColumnName: "embedding",
        metadataColumnName: "metadata",
        
    },
    distanceStrategy: "cosine",
})