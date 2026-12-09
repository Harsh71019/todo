import {
  CheckListIcon,
  Analytics01Icon,
  Tag01Icon,
  CreditCardIcon,
  TickDouble01Icon,
  Archive02Icon,
  Delete02Icon,
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';

export interface SectionConfig {
  href: '/tasks' | '/dashboard' | '/tags' | '/subscriptions' | '/completed' | '/archive' | '/trash';
  label: string;
  icon: IconSvgElement;
  aurora: [string, string, string];
  sparks: string[];
  accent: string;
}

export const SECTIONS: SectionConfig[] = [
  {
    href: '/tasks',
    label: 'Tasks',
    icon: CheckListIcon,
    aurora: ['#2b4cff', '#13d1a0', '#7b4dff'],
    sparks: ['#4f8dff', '#2dd4a0', '#ff7a45'],
    accent: '#4f8dff',
  },
  {
    href: '/dashboard',
    label: 'Analytics',
    icon: Analytics01Icon,
    aurora: ['#4f8dff', '#9b7bff', '#2dd4a0'],
    sparks: ['#4f8dff', '#9b7bff', '#2dd4a0'],
    accent: '#9b7bff',
  },
  {
    href: '/tags',
    label: 'Tags',
    icon: Tag01Icon,
    aurora: ['#6366f1', '#ec4899', '#8b5cf6'],
    sparks: ['#818cf8', '#ff5fa8', '#a78bfa'],
    accent: '#818cf8',
  },
  {
    href: '/subscriptions',
    label: 'Subs',
    icon: CreditCardIcon,
    aurora: ['#ff8a3d', '#ff3d8b', '#7b4dff'],
    sparks: ['#ffb347', '#ff5fa8', '#9b7bff'],
    accent: '#ffb347',
  },
  {
    href: '/completed',
    label: 'Done',
    icon: TickDouble01Icon,
    aurora: ['#047857', '#2dd4a0', '#38bdf8'],
    sparks: ['#2dd4a0', '#38bdf8', '#a78bfa'],
    accent: '#2dd4a0',
  },
  {
    href: '/archive',
    label: 'Archive',
    icon: Archive02Icon,
    aurora: ['#d97706', '#4f8dff', '#6366f1'],
    sparks: ['#fbbf24', '#4f8dff', '#818cf8'],
    accent: '#fbbf24',
  },
  {
    href: '/trash',
    label: 'Trash',
    icon: Delete02Icon,
    aurora: ['#e11d48', '#fb7185', '#7b4dff'],
    sparks: ['#f43f5e', '#ff7a45', '#a78bfa'],
    accent: '#f43f5e',
  },
];

export function sectionFor(pathname: string): SectionConfig {
  return SECTIONS.find((s) => pathname.startsWith(s.href)) ?? SECTIONS[0];
}
