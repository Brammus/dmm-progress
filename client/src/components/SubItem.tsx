import type { SubItem as SubItemType } from '@dmm/shared/types';

interface SubItemProps {
  subItem: SubItemType;
  parentId: string;
  onToggle: (parentId: string, subItemId: string, checked: boolean) => void;
}

export function SubItem({ subItem, parentId, onToggle }: SubItemProps) {
  return (
    <div className="sub-item">
      <label>
        <input
          type="checkbox"
          checked={subItem.checked}
          onChange={(e) => onToggle(parentId, subItem.id, e.target.checked)}
        />
        <span className={subItem.checked ? 'checked' : ''}>{subItem.text}</span>
      </label>
    </div>
  );
}
