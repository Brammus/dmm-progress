import { describe, test, expect } from 'bun:test';
import { mergeChecklist } from '../src/services/merger';
import { hashText } from '../src/services/parser';
import type { ChecklistItem, ChecklistState } from '@dmm/shared/types';

describe('Merge Algorithm', () => {
  test('first import creates new state', () => {
    const newItems: ChecklistItem[] = [
      {
        id: '1',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      }
    ];

    const result = mergeChecklist(null, newItems, 'test.md');

    expect(result.added).toBe(1);
    expect(result.preserved).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.newState.items).toHaveLength(1);
  });

  test('preserves checked status for matching items', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'existing-1',
          title: 'Test',
          text: 'Item 1',
          checked: true, // Already checked
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    const newItems: ChecklistItem[] = [
      {
        id: 'new-1',
        title: 'Test',
        text: 'Item 1', // Same text
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.preserved).toBe(1);
    expect(result.added).toBe(0);
    expect(result.newState.items[0].checked).toBe(true); // Preserved
    expect(result.newState.items[0].id).toBe('existing-1'); // Kept ID
  });

  test('adds new items as unchecked', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'existing-1',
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

    const newItems: ChecklistItem[] = [
      {
        id: 'new-1',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      },
      {
        id: 'new-2',
        title: 'Test',
        text: 'Item 2', // New item
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 2'),
        order: 1
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.added).toBe(1);
    expect(result.preserved).toBe(1);
    expect(result.newState.items).toHaveLength(2);
    expect(result.newState.items[1].checked).toBe(false); // New item unchecked
  });

  test('preserves IDs for matched items', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'stable-id-123',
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

    const newItems: ChecklistItem[] = [
      {
        id: 'different-id-456',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.newState.items[0].id).toBe('stable-id-123'); // Kept original
  });

  test('merges sub-items correctly', () => {
    const existingState: ChecklistState = {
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
              checked: true, // Checked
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

    const newItems: ChecklistItem[] = [
      {
        id: 'new-item-1',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [
          {
            id: 'new-sub-1',
            text: 'Sub 1', // Same sub-item
            checked: false,
            textHash: hashText('Sub 1')
          },
          {
            id: 'new-sub-2',
            text: 'Sub 2', // New sub-item
            checked: false,
            textHash: hashText('Sub 2')
          }
        ],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.newState.items[0].subItems).toHaveLength(2);
    expect(result.newState.items[0].subItems[0].checked).toBe(true); // Preserved
    expect(result.newState.items[0].subItems[0].id).toBe('sub-1'); // Kept ID
    expect(result.newState.items[0].subItems[1].checked).toBe(false); // New unchecked
  });

  test('handles reordered items', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'id-1',
          title: 'Test',
          text: 'Item 1',
          checked: true,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        },
        {
          id: 'id-2',
          title: 'Test',
          text: 'Item 2',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 2'),
          order: 1
        }
      ],
      itemsByHash: {}
    };

    // Reordered - Item 2 now comes first
    const newItems: ChecklistItem[] = [
      {
        id: 'new-id-2',
        title: 'Test',
        text: 'Item 2',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 2'),
        order: 0
      },
      {
        id: 'new-id-1',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 1
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.newState.items).toHaveLength(2);
    expect(result.newState.items[0].text).toBe('Item 2'); // New order
    expect(result.newState.items[1].text).toBe('Item 1');
    expect(result.newState.items[0].checked).toBe(false); // Preserved states
    expect(result.newState.items[1].checked).toBe(true);
  });

  test('counts removed items', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'id-1',
          title: 'Test',
          text: 'Item 1',
          checked: true,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        },
        {
          id: 'id-2',
          title: 'Test',
          text: 'Item 2',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 2'),
          order: 1
        }
      ],
      itemsByHash: {}
    };

    // Only Item 1 in new MD (Item 2 removed)
    const newItems: ChecklistItem[] = [
      {
        id: 'new-id-1',
        title: 'Test',
        text: 'Item 1',
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.removed).toBe(1);
    expect(result.preserved).toBe(1);
    expect(result.newState.items).toHaveLength(1);
  });

  test('handles modified item text as new item', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'id-1',
          title: 'Test',
          text: 'Original text',
          checked: true,
          subItems: [],
          images: [],
          textHash: hashText('Original text'),
          order: 0
        }
      ],
      itemsByHash: {}
    };

    const newItems: ChecklistItem[] = [
      {
        id: 'new-id-1',
        title: 'Test',
        text: 'Modified text', // Changed text
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Modified text'),
        order: 0
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.added).toBe(1); // Treated as new
    expect(result.removed).toBe(1); // Old one removed
    expect(result.preserved).toBe(0);
    expect(result.newState.items[0].checked).toBe(false); // New item unchecked
  });

  test('returns accurate merge statistics', () => {
    const existingState: ChecklistState = {
      version: 1,
      sourceFile: 'test.md',
      lastImported: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-01T00:00:00.000Z',
      items: [
        {
          id: 'id-1',
          title: 'Test',
          text: 'Item 1',
          checked: true,
          subItems: [],
          images: [],
          textHash: hashText('Item 1'),
          order: 0
        },
        {
          id: 'id-2',
          title: 'Test',
          text: 'Item 2',
          checked: false,
          subItems: [],
          images: [],
          textHash: hashText('Item 2'),
          order: 1
        }
      ],
      itemsByHash: {}
    };

    const newItems: ChecklistItem[] = [
      {
        id: 'new-1',
        title: 'Test',
        text: 'Item 1', // Existing
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 1'),
        order: 0
      },
      {
        id: 'new-3',
        title: 'Test',
        text: 'Item 3', // New
        checked: false,
        subItems: [],
        images: [],
        textHash: hashText('Item 3'),
        order: 1
      }
    ];

    const result = mergeChecklist(existingState, newItems, 'test.md');

    expect(result.added).toBe(1);     // Item 3
    expect(result.preserved).toBe(1); // Item 1
    expect(result.removed).toBe(1);   // Item 2
    expect(result.updated).toBe(0);
  });
});
