import React from 'react';
import {
  Utensils,
  Car,
  ReceiptText,
  ShoppingBag,
  HeartPulse,
  Film,
  Layers,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_MAP } from '../constants';
import type { ExpenseCategory, TransactionType } from '../types';

interface CategoryIconProps {
  category: ExpenseCategory;
  type?: TransactionType;
  size?: 'sm' | 'md';
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  type = 'expense',
  size = 'md',
}) => {
  const boxSize = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (type === 'income') {
    return (
      <div
        className={`flex ${boxSize} shrink-0 items-center justify-center bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300`}
      >
        <TrendingUp className={iconSize} />
      </div>
    );
  }

  const meta = CATEGORY_MAP[category] ?? CATEGORY_MAP['أخرى'];

  const renderIcon = () => {
    switch (category) {
      case 'طعام ومشروبات':
        return <Utensils className={iconSize} />;
      case 'مواصلات':
        return <Car className={iconSize} />;
      case 'فواتير':
        return <ReceiptText className={iconSize} />;
      case 'تسوق':
        return <ShoppingBag className={iconSize} />;
      case 'صحة':
        return <HeartPulse className={iconSize} />;
      case 'ترفيه':
        return <Film className={iconSize} />;
      default:
        return <Layers className={iconSize} />;
    }
  };

  return (
    <div
      className={`flex ${boxSize} shrink-0 items-center justify-center ${meta.softBg} ${meta.textColor}`}
    >
      {renderIcon()}
    </div>
  );
};
