import { createElement } from 'react';
import {
  Baby,
  Banknote,
  Book,
  Briefcase,
  Building,
  Bus,
  Car,
  CircleDashed,
  Coffee,
  Coins,
  CreditCard,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gem,
  Gift,
  GraduationCap,
  Headphones,
  HeartPulse,
  House,
  Landmark,
  PawPrint,
  Percent,
  PiggyBank,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Store,
  Tag,
  Utensils,
  Vault,
  Wallet,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import type { AccountType } from '@/db/types';

/** Icon keys are stored in the DB; never rename an existing key. */
export const ICONS: Record<string, LucideIcon> = {
  wallet: Wallet,
  bank: Landmark,
  'credit-card': CreditCard,
  'piggy-bank': PiggyBank,
  briefcase: Briefcase,
  banknote: Banknote,
  coins: Coins,
  building: Building,
  smartphone: Smartphone,
  gem: Gem,
  vault: Vault,
  home: House,
  car: Car,
  plane: Plane,
  gift: Gift,
  'shopping-bag': ShoppingBag,
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  fuel: Fuel,
  bus: Bus,
  zap: Zap,
  'heart-pulse': HeartPulse,
  film: Film,
  receipt: Receipt,
  'circle-dashed': CircleDashed,
  store: Store,
  percent: Percent,
  coffee: Coffee,
  book: Book,
  'graduation-cap': GraduationCap,
  dumbbell: Dumbbell,
  baby: Baby,
  'paw-print': PawPrint,
  shirt: Shirt,
  wifi: Wifi,
  headphones: Headphones,
  gamepad: Gamepad2,
  wrench: Wrench,
  tag: Tag,
};

export const ACCOUNT_ICON_KEYS = [
  'wallet',
  'bank',
  'credit-card',
  'piggy-bank',
  'briefcase',
  'banknote',
  'coins',
  'building',
  'smartphone',
  'gem',
  'vault',
  'home',
] as const;

export const CATEGORY_ICON_KEYS = Object.keys(ICONS);

export const DEFAULT_ACCOUNT_ICON: Record<AccountType, string> = {
  cash: 'wallet',
  bank: 'bank',
  credit: 'credit-card',
};

export { CATEGORY_SWATCHES as CATEGORY_COLORS } from '@/theme/chart-colors';

export function getIcon(key: string | null | undefined): LucideIcon {
  return (key && ICONS[key]) || CircleDashed;
}

/** Renders a registered icon by key (a static lookup, not a new component). */
export function AppIcon({ name, size = 20, color, strokeWidth = 2 }: { name: string | null | undefined; size?: number; color: string; strokeWidth?: number }) {
  return createElement(getIcon(name), { size, color, strokeWidth });
}
