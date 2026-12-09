import { Document } from "@langchain/core/documents";
import { prisma } from "../../lib/prisma";
import { vectorStore } from "../../lib/vectorStore";
import { Prisma } from "../../../generated/prisma/client";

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

  status: string;
  createdAt: Date;
  updatedAt: Date;
  category: {
    id: string;
    name: string;
    description: string | null;
    department: string;
    isActive: boolean;
    paymentRequired: boolean;
    paymentAmount: Prisma.Decimal | null;
    createdAt: Date;
    updatedAt: Date;
  };
};

const buildComplaintDocument = (complaint: IndexableComplaint) =>
  new Document({
    pageContent: [
      `Title: ${complaint.title}`,
      `Description: ${complaint.description}`,
      `Category: ${complaint.category.name}`,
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

export const upsertComplaintEmbeddings = async (complaintId: string) => {
  const complaints = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: {
      ...indexableComplaint,
      category: true,
    },
  });
  await vectorStore.delete({ ids: [complaintId] });
  if (!complaints) {
    return;
  }
  await vectorStore.addDocuments([buildComplaintDocument(complaints)], {
    ids: [complaints.id],
  });
};

export const indexAllComplaints = async () => {
  const complaints = await prisma.complaint.findMany({
    select: {
      ...indexableComplaint,
      category: true,
    },
  });
  await Promise.all(
    complaints.map((complaint) => upsertComplaintEmbeddings(complaint.id)),
  );

  for (let i = 0; i < complaints.length; i += INDEX_BACHEL_SIZE) {
    const batch = complaints.slice(i, i + INDEX_BACHEL_SIZE);
    const ids = batch.map((complaint) => complaint.id);
    await vectorStore.delete({ ids });
    await vectorStore.addDocuments(batch.map(buildComplaintDocument), { ids });
  }
  return complaints.length;
};
