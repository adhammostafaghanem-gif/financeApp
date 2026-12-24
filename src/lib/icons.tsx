import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  MoreHorizontal,
  Music,
  PiggyBank,
  Plane,
  Repeat,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryIconKey } from '../types/finance';

const ICON_MAP: Record<CategoryIconKey, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  film: Film,
  'graduation-cap': GraduationCap,
  sparkles: Sparkles,
  laptop: Laptop,
  repeat: Repeat,
  'heart-pulse': HeartPulse,
  'more-horizontal': MoreHorizontal,
  wallet: Wallet,
  gift: Gift,
  briefcase: Briefcase,
  coins: Coins,
  home: Home,
  coffee: Coffee,
  plane: Plane,
  smartphone: Smartphone,
  'book-open': BookOpen,
  dumbbell: Dumbbell,
  shield: Shield,
  target: Target,
  landmark: Landmark,
  music: Music,
  wrench: Wrench,
  'credit-card': CreditCard,
  'piggy-bank': PiggyBank,
  'trending-up': TrendingUp,
};

export function getCategoryIcon(key: string): LucideIcon {
  return ICON_MAP[key as CategoryIconKey] ?? MoreHorizontal;
}

export function isValidIconKey(key: string): key is CategoryIconKey {
  return key in ICON_MAP;
}

export function CategoryIconBadge({
  icon,
  color,
  size = 'md',
}: {
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const Icon = getCategoryIcon(icon);
  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-9 h-9 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-[18px] h-[18px]';

  return (
    <span
      className={`${boxClass} shrink-0 inline-flex items-center justify-center`}
      style={{
        backgroundColor: `${color}1F`,
        color,
      }}
      aria-hidden="true"
    >
      <Icon className={iconClass} strokeWidth={1.85} />
    </span>
  );
}
