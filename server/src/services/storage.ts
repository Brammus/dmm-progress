import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import type { ChecklistState, ChecklistItem, SubItem, ItemId } from '@dmm/shared/types';

export type ChecklistType = 'main' | 'alt';

export class StorageService {
  private dataDir: string;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data');
  }

  private getChecklistFile(type: ChecklistType): string {
    return path.join(this.dataDir, `${type}-checklist.json`);
  }

  /**
   * Ensure data directory exists
   */
  async ensureDataDir(): Promise<void> {
    if (!existsSync(this.dataDir)) {
      await mkdir(this.dataDir, { recursive: true });
    }
  }

  /**
   * Load checklist state from JSON file
   */
  async load(type: ChecklistType = 'main'): Promise<ChecklistState | null> {
    try {
      const content = await readFile(this.getChecklistFile(type), 'utf-8');
      return JSON.parse(content);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null; // File doesn't exist yet
      }
      throw error;
    }
  }

  /**
   * Save checklist state to JSON file
   */
  async save(state: ChecklistState, type: ChecklistType = 'main'): Promise<void> {
    await this.ensureDataDir();
    await writeFile(
      this.getChecklistFile(type),
      JSON.stringify(state, null, 2),
      'utf-8'
    );
  }

  /**
   * Update a single item's checked status
   */
  async updateItem(itemId: ItemId, checked: boolean, type: ChecklistType = 'main'): Promise<ChecklistItem> {
    const state = await this.load(type);
    if (!state) {
      throw new Error('No checklist loaded');
    }

    const item = state.items.find(i => i.id === itemId);
    if (!item) {
      throw new Error(`Item not found: ${itemId}`);
    }

    item.checked = checked;
    state.lastModified = new Date().toISOString();

    await this.save(state, type);
    return item;
  }

  /**
   * Update a sub-item's checked status
   */
  async updateSubItem(
    itemId: ItemId,
    subItemId: ItemId,
    checked: boolean,
    type: ChecklistType = 'main'
  ): Promise<SubItem> {
    const state = await this.load(type);
    if (!state) {
      throw new Error('No checklist loaded');
    }

    const item = state.items.find(i => i.id === itemId);
    if (!item) {
      throw new Error(`Item not found: ${itemId}`);
    }

    const subItem = item.subItems.find(s => s.id === subItemId);
    if (!subItem) {
      throw new Error(`Sub-item not found: ${subItemId}`);
    }

    subItem.checked = checked;
    state.lastModified = new Date().toISOString();

    await this.save(state, type);
    return subItem;
  }

  /**
   * Get progress statistics
   */
  async getProgress(type: ChecklistType = 'main') {
    const state = await this.load(type);
    if (!state) {
      return {
        total: 0,
        completed: 0,
        percentage: 0,
        itemProgress: []
      };
    }

    let totalItems = 0;
    let completedItems = 0;
    const itemProgress = [];

    for (const item of state.items) {
      const itemTotal = 1 + item.subItems.length;
      let itemCompleted = item.checked ? 1 : 0;

      for (const sub of item.subItems) {
        if (sub.checked) itemCompleted++;
      }

      totalItems += itemTotal;
      completedItems += itemCompleted;

      itemProgress.push({
        itemId: item.id,
        completed: itemCompleted,
        total: itemTotal
      });
    }

    return {
      total: totalItems,
      completed: completedItems,
      percentage: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
      itemProgress
    };
  }
}
