import { ChecklistItem } from './ChecklistItem';
import type { ChecklistItem as ChecklistItemType } from '@dmm/shared/types';

interface ChecklistProps {
  items: ChecklistItemType[];
  onToggleItem: (itemId: string, checked: boolean) => void;
  onToggleSubItem: (itemId: string, subItemId: string, checked: boolean) => void;
  hideCompleted?: boolean;
}

export function Checklist({ items, onToggleItem, onToggleSubItem, hideCompleted = false }: ChecklistProps) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>No checklist loaded. Import a markdown file to get started.</p>
      </div>
    );
  }

  // Filter out completed items if hideCompleted is true
  const filteredItems = hideCompleted
    ? items.filter(item => !item.checked)
    : items;

  if (filteredItems.length === 0 && hideCompleted) {
    return (
      <div className="empty-state">
        <p>All tasks completed! 🎉</p>
      </div>
    );
  }

  // Group items by title (heading)
  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.title]) {
      acc[item.title] = [];
    }
    acc[item.title].push(item);
    return acc;
  }, {} as Record<string, ChecklistItemType[]>);

  return (
    <div className="checklist">
      {Object.entries(groupedItems).map(([title, titleItems]) => (
        <div key={title} className="checklist-section">
          <h2>{title}</h2>
          <div className="section-items">
            {titleItems.map((item) => (
              <ChecklistItem
                key={item.id}
                item={item}
                onToggleItem={onToggleItem}
                onToggleSubItem={onToggleSubItem}
                hideCompleted={hideCompleted}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
