import type { DesignDocument } from "./document";

export interface DesignDTO {
  id: string;
  brandId: string | null;
  title: string;
  format: string;
  width: number;
  height: number;
  document: DesignDocument;
  updatedAt: string;
  /** Short-lived signed URLs for the images used by the document, keyed by Storage path. */
  imageUrls: Record<string, string>;
}
