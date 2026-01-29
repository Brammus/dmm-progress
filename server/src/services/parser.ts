import { marked } from 'marked';
import { createHash, randomUUID } from 'crypto';
import type { ChecklistItem, SubItem, ImageReference, ItemId } from '@dmm/shared/types';

export interface ParseResult {
  items: ChecklistItem[];
  images: ImageReference[];
}

/**
 * Parse markdown content into checklist items
 */
export function parseMarkdown(mdContent: string, mdFilePath: string): ParseResult {
  const tokens = marked.lexer(mdContent);
  const items: ChecklistItem[] = [];
  const images: ImageReference[] = [];

  let currentHeading: string = 'Untitled';
  let order = 0;

  for (const token of tokens) {
    // Track current heading for context
    if (token.type === 'heading' && token.depth === 1) {
      currentHeading = token.text;
    }

    // Process lists
    if (token.type === 'list') {
      for (const listItem of token.items) {
        const itemText = extractText(listItem);
        if (!itemText) continue; // Skip empty items

        const subItems = extractSubItems(listItem);
        const itemImages = extractImages(listItem, mdFilePath);

        const item: ChecklistItem = {
          id: randomUUID(),
          title: currentHeading,
          text: itemText,
          checked: false,
          subItems,
          images: itemImages,
          textHash: hashText(itemText),
          order: order++
        };

        items.push(item);
        images.push(...itemImages);
      }
    }

    // Extract standalone images (not in lists)
    if (token.type === 'paragraph') {
      const paragraphImages = extractImagesFromParagraph(token, mdFilePath);
      images.push(...paragraphImages);
    }
  }

  return { items, images };
}

/**
 * Extract plain text from a list item token
 */
function extractText(listItem: marked.Tokens.ListItem): string {
  if (!listItem.tokens) return '';

  let text = '';
  for (const token of listItem.tokens) {
    if (token.type === 'text') {
      text += token.text;
    } else if (token.type === 'paragraph') {
      text += extractTextFromParagraph(token);
    }
  }

  return text.trim();
}

/**
 * Extract text from paragraph token
 */
function extractTextFromParagraph(paragraph: marked.Tokens.Paragraph): string {
  if (!paragraph.tokens) return '';

  let text = '';
  for (const token of paragraph.tokens) {
    if (token.type === 'text') {
      text += token.text;
    } else if (token.type === 'image') {
      // Skip images in text extraction
      continue;
    }
  }

  return text.trim();
}

/**
 * Extract sub-items (nested list items)
 */
function extractSubItems(listItem: marked.Tokens.ListItem): SubItem[] {
  if (!listItem.tokens) return [];

  const subItems: SubItem[] = [];

  for (const token of listItem.tokens) {
    if (token.type === 'list') {
      // Found nested list - extract only first level
      for (const subListItem of token.items) {
        const subText = extractText(subListItem);
        if (!subText) continue;

        subItems.push({
          id: randomUUID(),
          text: subText,
          checked: false,
          textHash: hashText(subText)
        });
      }
    }
  }

  return subItems;
}

/**
 * Extract images from list item
 */
function extractImages(listItem: marked.Tokens.ListItem, mdFilePath: string): ImageReference[] {
  if (!listItem.tokens) return [];

  const images: ImageReference[] = [];

  for (const token of listItem.tokens) {
    if (token.type === 'paragraph' && token.tokens) {
      for (const innerToken of token.tokens) {
        if (innerToken.type === 'image') {
          images.push({
            id: randomUUID(),
            altText: innerToken.text || '',
            originalPath: innerToken.href,
            serverPath: '' // Will be populated when copying image
          });
        }
      }
    }
  }

  return images;
}

/**
 * Extract images from paragraph token
 */
function extractImagesFromParagraph(paragraph: marked.Tokens.Paragraph, mdFilePath: string): ImageReference[] {
  if (!paragraph.tokens) return [];

  const images: ImageReference[] = [];

  for (const token of paragraph.tokens) {
    if (token.type === 'image') {
      images.push({
        id: randomUUID(),
        altText: token.text || '',
        originalPath: token.href,
        serverPath: ''
      });
    }
  }

  return images;
}

/**
 * Hash text for merge matching (SHA-256 of normalized text)
 */
export function hashText(text: string): string {
  // Normalize: lowercase, trim, collapse whitespace
  const normalized = text.toLowerCase().trim().replace(/\s+/g, ' ');
  return createHash('sha256').update(normalized, 'utf-8').digest('hex');
}
