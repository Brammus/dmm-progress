import { SubItem } from './SubItem';
import { ImageDisplay } from './ImageDisplay';
import type { ChecklistItem as ChecklistItemType } from '@dmm/shared/types';

interface ChecklistItemProps {
  item: ChecklistItemType;
  onToggleItem: (itemId: string, checked: boolean) => void;
  onToggleSubItem: (itemId: string, subItemId: string, checked: boolean) => void;
  hideCompleted?: boolean;
}

export function ChecklistItem({ item, onToggleItem, onToggleSubItem, hideCompleted = false }: ChecklistItemProps) {
  // Filter sub-items if hideCompleted is true
  const visibleSubItems = hideCompleted
    ? item.subItems.filter(sub => !sub.checked)
    : item.subItems;

  return (
    <div className={`checklist-item ${item.checked ? 'checked' : ''}`}>
      <div className="item-main">
        <label>
          <input
            type="checkbox"
            checked={item.checked}
            onChange={(e) => onToggleItem(item.id, e.target.checked)}
          />
          <span className="item-text">{item.text}</span>
        </label>
      </div>

      {item.images.length > 0 && (
        <ImageDisplay images={item.images} />
      )}

      {visibleSubItems.length > 0 && (
        <div className="sub-items">
          {visibleSubItems.map((subItem) => (
            <SubItem
              key={subItem.id}
              subItem={subItem}
              parentId={item.id}
              onToggle={onToggleSubItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
