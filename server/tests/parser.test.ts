import { describe, test, expect } from 'bun:test';
import { parseMarkdown } from '../src/services/parser';
import type { ChecklistItem } from '@dmm/shared/types';

describe('Markdown Parser', () => {
  test('parses simple bullet points as items', () => {
    const md = `
# Project Setup

- Install dependencies
- Configure environment
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(2);
    expect(result.items[0].title).toBe('Project Setup');
    expect(result.items[0].text).toBe('Install dependencies');
    expect(result.items[0].checked).toBe(false);
    expect(result.items[0].subItems).toHaveLength(0);
  });

  test('parses nested bullets as sub-items', () => {
    const md = `
# Tasks

- Main task 1
  - Sub-task 1.1
  - Sub-task 1.2
- Main task 2
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(2);
    expect(result.items[0].subItems).toHaveLength(2);
    expect(result.items[0].subItems[0].text).toBe('Sub-task 1.1');
    expect(result.items[0].subItems[1].text).toBe('Sub-task 1.2');
    expect(result.items[1].subItems).toHaveLength(0);
  });

  test('generates unique IDs for items and sub-items', () => {
    const md = `
# Test

- Item 1
  - Sub 1
- Item 2
`;

    const result = parseMarkdown(md, '/test/file.md');

    const ids = new Set([
      result.items[0].id,
      result.items[0].subItems[0].id,
      result.items[1].id
    ]);

    expect(ids.size).toBe(3); // All unique
  });

  test('generates text hashes for matching', () => {
    const md = `
# Test

- Item with text
  - Sub item
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items[0].textHash).toBeTruthy();
    expect(result.items[0].textHash).toHaveLength(64); // SHA-256 hex length
    expect(result.items[0].subItems[0].textHash).toBeTruthy();
  });

  test('normalizes text for consistent hashing', () => {
    const md1 = `- Item  with   spaces`;
    const md2 = `- Item with spaces`;

    const result1 = parseMarkdown(md1, '/test/file.md');
    const result2 = parseMarkdown(md2, '/test/file.md');

    // Same hash despite different whitespace
    expect(result1.items[0].textHash).toBe(result2.items[0].textHash);
  });

  test('handles multiple headings', () => {
    const md = `
# Section 1

- Item 1

# Section 2

- Item 2
- Item 3
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(3);
    expect(result.items[0].title).toBe('Section 1');
    expect(result.items[1].title).toBe('Section 2');
    expect(result.items[2].title).toBe('Section 2');
  });

  test('handles items without headings', () => {
    const md = `
- Item 1
- Item 2
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(2);
    expect(result.items[0].title).toBe('Untitled');
    expect(result.items[1].title).toBe('Untitled');
  });

  test('handles empty markdown file', () => {
    const md = ``;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(0);
  });

  test('preserves order with order field', () => {
    const md = `
# Test

- First
- Second
- Third
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items[0].order).toBe(0);
    expect(result.items[1].order).toBe(1);
    expect(result.items[2].order).toBe(2);
  });

  test('extracts images with alt text', () => {
    const md = `
# Test

- Item with image

![Architecture Diagram](./diagrams/arch.png)

- Another item
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.images).toHaveLength(1);
    expect(result.images[0].altText).toBe('Architecture Diagram');
    expect(result.images[0].originalPath).toBe('./diagrams/arch.png');
  });

  test('handles markdown with only headings', () => {
    const md = `
# Heading 1

# Heading 2
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(0);
  });

  test('ignores deeply nested lists (only 2 levels)', () => {
    const md = `
# Test

- Item
  - Sub-item level 1
    - Sub-item level 2 (should be ignored)
`;

    const result = parseMarkdown(md, '/test/file.md');

    expect(result.items).toHaveLength(1);
    expect(result.items[0].subItems).toHaveLength(1);
    expect(result.items[0].subItems[0].text).toBe('Sub-item level 1');
  });
});
