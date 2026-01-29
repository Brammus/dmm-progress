import type { ChecklistState, MergeResult, ProgressStats, ChecklistItem, SubItem } from '@dmm/shared/types';

const API_BASE = '/api';

export type ChecklistType = 'main' | 'alt';

export const api = {
  /**
   * Get current checklist state
   */
  async getChecklist(type: ChecklistType = 'main'): Promise<ChecklistState> {
    const response = await fetch(`${API_BASE}/checklist?type=${type}`);
    if (!response.ok) throw new Error('Failed to fetch checklist');
    return response.json();
  },

  /**
   * Update item checked status
   */
  async updateItem(itemId: string, checked: boolean, type: ChecklistType = 'main'): Promise<ChecklistItem> {
    const response = await fetch(`${API_BASE}/checklist/items/${itemId}?type=${type}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked })
    });
    if (!response.ok) throw new Error('Failed to update item');
    return response.json();
  },

  /**
   * Update sub-item checked status
   */
  async updateSubItem(itemId: string, subItemId: string, checked: boolean, type: ChecklistType = 'main'): Promise<SubItem> {
    const response = await fetch(`${API_BASE}/checklist/items/${itemId}/subitems/${subItemId}?type=${type}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked })
    });
    if (!response.ok) throw new Error('Failed to update sub-item');
    return response.json();
  },

  /**
   * Import markdown file (automatically detects main/alt from filename)
   */
  async importMarkdown(file: File): Promise<MergeResult & { type: ChecklistType }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/checklist/import`, {
      method: 'POST',
      body: formData
    });
    if (!response.ok) throw new Error('Failed to import markdown');
    return response.json();
  },

  /**
   * Get progress statistics
   */
  async getProgress(type: ChecklistType = 'main'): Promise<ProgressStats> {
    const response = await fetch(`${API_BASE}/checklist/progress?type=${type}`);
    if (!response.ok) throw new Error('Failed to fetch progress');
    return response.json();
  },

  /**
   * Auto-load checklists from data/main.md and data/alt.md
   */
  async autoLoad(): Promise<{
    main: { loaded: boolean; error?: string; merged?: any };
    alt: { loaded: boolean; error?: string; merged?: any };
  }> {
    const response = await fetch(`${API_BASE}/checklist/auto-load`);
    if (!response.ok) throw new Error('Failed to auto-load checklists');
    return response.json();
  }
};
