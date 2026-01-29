import { describe, test, expect, beforeEach, afterEach } from 'bun:test';
import { StorageService } from '../src/services/storage';
import { hashText } from '../src/services/parser';
import type { ChecklistState, ChecklistItem } from '@dmm/shared/types';
import { unlink, mkdir, rm } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

// Use a temp directory for tests
const TEST_DATA_DIR = path.join(process.cwd(), 'tests', 'test-data');
const TEST_FILE_MAIN = path.join(TEST_DATA_DIR, 'main-checklist.json');
const TEST_FILE_ALT = path.join(TEST_DATA_DIR, 'alt-checklist.json');

describe('Storage Service', () => {
  let storage: StorageService;

  beforeEach(async () => {
    // Create fresh test storage
    storage = new StorageService(TEST_DATA_DIR);

    // Clean up any existing test data
    if (existsSync(TEST_DATA_DIR)) {
      await rm(TEST_DATA_DIR, { recursive: true, force: true });
    }
  });

  afterEach(async () => {
    // Clean up after tests
    if (existsSync(TEST_DATA_DIR)) {
      await rm(TEST_DATA_DIR, { recursive: true, force: true });
    }
  });

  test('creates data directory if missing', async () => {
    expect(existsSync(TEST_DATA_DIR)).toBe(false);

    await storage.ensureDataDir();

    expect(existsSync(TEST_DATA_DIR)).toBe(true);
  });

  test('saves state to JSON file', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'item-1',
          title: 'Test',
          text: 'Item 1',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    await storage.save(state, 'main');

    expect(existsSync(TEST_FILE_MAIN)).toBe(true);
  });

  test('loads state from JSON file', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'item-1',
          title: 'Test',
          text: 'Item 1',
          checked: true,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    await storage.save(state);
    const loaded = await storage.load();

    expect(loaded).not.toBeNull();
    expect(loaded?.items).toHaveLength(1);
    expect(loaded?.items[0].text).toBe('Item 1');
    expect(loaded?.items[0].checked).toBe(true);
  });

  test('returns null for missing file', async () => {
    const loaded = await storage.load();

    expect(loaded).toBeNull();
  });

  test('updates item checked status', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'item-1',
          title: 'Test',
          text: 'Item 1',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    await storage.save(state);

    const updatedItem = await storage.updateItem('item-1', true);

    expect(updatedItem.checked).toBe(true);

    // Verify it's persisted
    const loaded = await storage.load();
    expect(loaded?.items[0].checked).toBe(true);
  });

  test('updates sub-item checked status', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'item-1',
          title: 'Test',
          text: 'Item 1',
          checked: false,
          subItems: [
            {
              id: 'sub-1',
              text: 'Sub 1',
              checked: false,
              textHash: hashText('Sub 1')
            }
          ],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    await storage.save(state);

    const updatedSubItem = await storage.updateSubItem('item-1', 'sub-1', true);

    expect(updatedSubItem.checked).toBe(true);

    // Verify it's persisted
    const loaded = await storage.load();
    expect(loaded?.items[0].subItems[0].checked).toBe(true);
  });

  test('updates lastModified timestamp on item update', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'item-1',
          title: 'Test',
          text: 'Item 1',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    await storage.save(state);

    // Wait a bit to ensure timestamp changes
    await new Promise(resolve => setTimeout(resolve, 10));

    await storage.updateItem('item-1', true);

    const loaded = await storage.load();
    expect(loaded?.lastModified).not.toBe('2024-01-01T00:00:00.000Z');
  });

  test('throws error when updating non-existent item', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [],
      itemsByHash: {}
    };

    await storage.save(state);

    expect(async () => {
      await storage.updateItem('non-existent', true);
    }).toThrow();
  });

  test('throws error when no checklist is loaded', async () => {
    expect(async () => {
      await storage.updateItem('item-1', true);
    }).toThrow();
  });

  test('preserves all data during round-trip', async () => {
    const state: ChecklistState = {
      version: 1,
      sourceFile: 'complex.md',
      lastImported: '2024-01-01T12:34:56.789Z',
      lastModified: '2024-01-02T12:34:56.789Z',
      items: [
        {
          id: 'item-1',
          title: 'Section 1',
          text: 'Main item',
          checked: true,
          subItems: [
            {
              id: 'sub-1',
              text: 'Sub item',
              checked: false,
              textHash: hashText('Sub item')
            }
          ],
          images: [
            {
              id: 'img-1',
              altText: 'Test Image',
              originalPath: './test.png',
              serverPath: '/api/images/test.png'
            }
          ],
          textHash: hashText('Main item'),
          order: 0
        }
      ],
      itemsByHash: {
        [hashText('Main item')]: 'item-1'
      }
    };

    await storage.save(state);
    const loaded = await storage.load();

    expect(loaded).toEqual(state);
  });
});
