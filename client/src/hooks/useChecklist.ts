import { useState, useEffect } from 'react';
import { api, type ChecklistType } from '../services/api';
import type { ChecklistState, ChecklistItem, MergeResult } from '@dmm/shared/types';

export function useChecklist(type: ChecklistType = 'main') {
  const [state, setState] = useState<ChecklistState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<MergeResult | null>(null);

  // Load initial state
  useEffect(() => {
    loadChecklist();
  }, [type]);

  async function loadChecklist() {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getChecklist(type);
      setState(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleItem(itemId: string, checked: boolean) {
    try {
      await api.updateItem(itemId, checked, type);

      // Update local state optimistically
      if (state) {
        const newState = { ...state };
        const item = newState.items.find(i => i.id === itemId);
        if (item) {
          item.checked = checked;
          setState(newState);
        }
      }
    } catch (err: any) {
      setError(err.message);
      // Reload to get correct state
      await loadChecklist();
    }
  }

  async function toggleSubItem(itemId: string, subItemId: string, checked: boolean) {
    try {
      await api.updateSubItem(itemId, subItemId, checked, type);

      // Update local state optimistically
      if (state) {
        const newState = { ...state };
        const item = newState.items.find(i => i.id === itemId);
        if (item) {
          const subItem = item.subItems.find(s => s.id === subItemId);
          if (subItem) {
            subItem.checked = checked;
            setState(newState);
          }
        }
      }
    } catch (err: any) {
      setError(err.message);
      // Reload to get correct state
      await loadChecklist();
    }
  }

  async function importFile(file: File) {
    try {
      setLoading(true);
      setError(null);
      const result = await api.importMarkdown(file);

      // Only update state if the imported file matches this checklist type
      if (result.type === type) {
        setUploadStatus(result);
        setState(result.newState);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function clearUploadStatus() {
    setUploadStatus(null);
  }

  return {
    state,
    loading,
    error,
    uploadStatus,
    toggleItem,
    toggleSubItem,
    importFile,
    clearUploadStatus,
    reload: loadChecklist
  };
}
