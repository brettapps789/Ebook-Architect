export interface Chapter {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface EbookMetadata {
  title: string;
  subtitle: string;
  author: string;
  description: string;
  keywords: string[];
  genre: string;
}

export interface EbookProject {
  id: string;
  metadata: EbookMetadata;
  chapters: Chapter[];
  createdAt: number;
  updatedAt: number;
}
