import sanitizeHtml from "sanitize-html";
import { ContentPage } from "../models/ContentPage.js";
import { notFoundError } from "../utils/AppError.js";

const SANITIZE_OPTIONS = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "br",
    "ul",
    "ol",
    "li",
    "strong",
    "em",
    "a",
    "blockquote",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
};

export const getPublishedContentPage = async (slug) => {
  const page = await ContentPage.findOne({
    slug: slug.toLowerCase(),
    isPublished: true,
  })
    .select("slug title content updatedAt")
    .lean();

  if (!page) {
    throw notFoundError("Content page not found", "CONTENT_NOT_FOUND");
  }

  return page;
};

export const listAdminContentPages = async () => {
  return ContentPage.find({}).sort({ slug: 1 }).lean();
};

export const upsertContentPage = async (slug, { title, content, isPublished = true }) => {
  const cleanHtml = sanitizeHtml(content, SANITIZE_OPTIONS);
  return ContentPage.findOneAndUpdate(
    { slug: slug.toLowerCase() },
    {
      $set: {
        slug: slug.toLowerCase(),
        title,
        content: cleanHtml,
        isPublished,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );
};
