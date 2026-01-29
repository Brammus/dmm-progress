export type ItemId = string; // UUID v4

export interface ImageReference {
  id: ItemId;
  altText: string;
  originalPath: string;  // Path from MD file
  serverPath: string;    // Resolved server path for serving
}

export interface SubItem {
  id: ItemId;
  text: string;
  checked: boolean;
  textHash: string; // SHA-256 hash of normalized text for matching
}

export interface ChecklistItem {
  id: ItemId;
  title: string;         // The heading text
  text: string;          // Main item text (bullet point)
  checked: boolean;
  subItems: SubItem[];
  images: ImageReference[];
  textHash: string;      // For matching during merge
  order: number;         // Preserve original order from MD
}

export interface ChecklistState {
  version: number;           // Schema version for migrations
  sourceFile: string;        // Original MD filename
  lastImported: string;      // ISO timestamp
  lastModified: string;      // ISO timestamp
  items: ChecklistItem[];
  itemsByHash: Record<string, ItemId>; // Fast lookup for merge
}

export interface MergeResult {
  added: number;
  updated: number;
  preserved: number;
  removed: number;
  newState: ChecklistState;
}

export interface ProgressStats {
  total: number;
  completed: number;
  percentage: number;
  itemProgress: Array<{
    itemId: ItemId;
    completed: number;
    total: number;
  }>;
}
