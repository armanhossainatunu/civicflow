import { Document } from "@langchain/core/documents";
import { prisma } from "../../lib/prisma";
import { vectorStore } from "../../lib/vectorStore";

const INDEX_BACHEL_SIZE = 20;

const indexableComplaint = {
  id: true,
  title: true,
  description: true,
  category: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;
type IndexableComplaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

const buildComplaintDocument = (complaint: IndexableComplaint) => {
  new Document({
    pageContent: [
      `Title: ${complaint.title}`,
      `Description: ${complaint.description}`,
      `Category: ${complaint.category}`,
      `Status: ${complaint.status}`,
      `Created At: ${complaint.createdAt}`,
      `Updated At: ${complaint.updatedAt}`,
    ]
      .filter(Boolean)
      .join("\n"),
    metadata: {
      id: complaint.id,
    },
  });
};

export const upsertComplaintEmbeddings = async (complaintId: string) => {
  const complaints = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: {
        ...indexableComplaint,
    },
  });
  await vectorStore.delete({ids : [complaintId]})
};
