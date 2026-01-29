import type { ChecklistItem, ChecklistState, MergeResult, SubItem } from '@dmm/shared/types';

/**
 * Merge new checklist items with existing state, preserving user progress
 */
export function mergeChecklist(
  existingState: ChecklistState | null,
  newItems: ChecklistItem[],
  sourceFile: string
): MergeResult {
  // First import - just create new state
  if (!existingState) {
    const newState = createNewState(newItems, sourceFile);
    return {
      added: newItems.length,
      updated: 0,
      preserved: 0,
      removed: 0,
      newState
    };
  }

  const result: MergeResult = {
    added: 0,
    updated: 0,
    preserved: 0,
    removed: 0,
    newState: {
      version: existingState.version,
      sourceFile,
      lastImported: new Date().toISOString(),
      lastModified: new Date().toISOString(),
      items: [],
      itemsByHash: {}
    }
  };

  // Build hash map of existing items for O(1) lookup
  const existingByHash = new Map<string, ChecklistItem>();
  for (const item of existingState.items) {
    existingByHash.set(item.textHash, item);
  }

  const processedHashes = new Set<string>();

  // Process new items in order (MD defines canonical order)
  for (const newItem of newItems) {
    const existing = existingByHash.get(newItem.textHash);

    if (existing) {
      // Item exists - preserve checked status and ID
      const merged: ChecklistItem = {
        ...newItem,
        id: existing.id,          // Keep original ID
        checked: existing.checked, // Preserve checked status
        subItems: mergeSubItems(existing.subItems, newItem.subItems)
      };

      result.newState.items.push(merged);
      result.preserved++;
      processedHashes.add(newItem.textHash);
    } else {
      // New item - add as unchecked
      result.newState.items.push(newItem);
      result.added++;
    }
  }

  // Count removed items (existed before but not in new MD)
  result.removed = existingState.items.length - result.preserved;

  // Build itemsByHash index for fast lookup
  result.newState.itemsByHash = {};
  for (const item of result.newState.items) {
    result.newState.itemsByHash[item.textHash] = item.id;
  }

  return result;
}

/**
 * Merge sub-items, preserving checked status for matching items
 */
function mergeSubItems(
  existingSubItems: SubItem[],
  newSubItems: SubItem[]
): SubItem[] {
  const existingByHash = new Map<string, SubItem>();
  for (const sub of existingSubItems) {
    existingByHash.set(sub.textHash, sub);
  }

  return newSubItems.map(newSub => {
    const existing = existingByHash.get(newSub.textHash);
    if (existing) {
      // Preserve checked status and ID
      return {
        ...newSub,
        id: existing.id,
        checked: existing.checked
      };
    }
    return newSub; // New sub-item, keep as is
  });
}

/**
 * Create new state from items (first import)
 */
function createNewState(items: ChecklistItem[], sourceFile: string): ChecklistState {
  const now = new Date().toISOString();

  const itemsByHash: Record<string, string> = {};
  for (const item of items) {
    itemsByHash[item.textHash] = item.id;
  }

  return {
    version: 1,
    sourceFile,
    lastImported: now,
    lastModified: now,
    items,
    itemsByHash
  };
}
