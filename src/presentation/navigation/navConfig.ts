import type React from 'react';
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Calendar,
  User,
  Shield,
  Award,
  BookOpen,
  Mail,
  ClipboardCheck,
  Trophy,
  Globe,
  Scale,
} from 'lucide-react';
import type { LoggedUser } from '@/domain/models/auth';

export type UserRole = LoggedUser['role'];

export type NavGroupId = 'central' | 'pessoas' | 'financeiro' | 'tatame';

export interface NavItemConfig {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
  group: NavGroupId;
  roles: UserRole[];
  mobilePrimaryFor?: UserRole[];
}

export const NAV_GROUP_LABELS: Record<NavGroupId, string> = {
  central: 'Central',
  pessoas: 'Pessoas & Evolução',
  financeiro: 'Financeiro',
  tatame: 'Tatame & Academia',
};

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Central Operacional',
    shortLabel: 'Central',
    icon: LayoutDashboard,
    group: 'central',
    roles: ['admin', 'teacher'],
    mobilePrimaryFor: ['admin', 'teacher'],
  },
  {
    id: 'my-journey',
    label: 'Minha Central',
    shortLabel: 'Central',
    icon: Trophy,
    group: 'central',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'my-attendance',
    label: 'Minha Frequência',
    shortLabel: 'Frequência',
    icon: ClipboardCheck,
    group: 'central',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'my-graduations',
    label: 'Minhas Graduações',
    shortLabel: 'Graduações',
    icon: Award,
    group: 'central',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'profile',
    label: 'Meu Perfil',
    shortLabel: 'Perfil',
    icon: User,
    group: 'central',
    roles: ['admin', 'teacher', 'student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'students',
    label: 'Alunos & Turmas',
    shortLabel: 'Alunos',
    icon: Users,
    group: 'pessoas',
    roles: ['admin', 'teacher'],
    mobilePrimaryFor: ['admin', 'teacher'],
  },
  {
    id: 'attendance-report',
    label: 'Chamada & Frequência',
    shortLabel: 'Frequência',
    icon: ClipboardCheck,
    group: 'pessoas',
    roles: ['admin', 'teacher'],
    mobilePrimaryFor: ['admin', 'teacher'],
  },
  {
    id: 'batch-graduation',
    label: 'Graduações & Diplomas',
    shortLabel: 'Graduações',
    icon: Award,
    group: 'pessoas',
    roles: ['admin'],
  },
  {
    id: 'teachers',
    label: 'Equipe & Professores',
    shortLabel: 'Equipe',
    icon: Shield,
    group: 'pessoas',
    roles: ['admin', 'teacher'],
  },
  {
    id: 'financial',
    label: 'Mensalidades & Pix',
    shortLabel: 'Financeiro',
    icon: DollarSign,
    group: 'financeiro',
    roles: ['admin'],
    mobilePrimaryFor: ['admin'],
  },
  {
    id: 'schedule',
    label: 'Horários & Unidades',
    shortLabel: 'Horários',
    icon: Calendar,
    group: 'tatame',
    roles: ['admin', 'teacher', 'student'],
    mobilePrimaryFor: ['teacher'],
  },
  {
    id: 'techniques',
    label: 'Currículo de Técnicas',
    shortLabel: 'Técnicas',
    icon: BookOpen,
    group: 'tatame',
    roles: ['admin', 'teacher', 'student'],
  },
  {
    id: 'graduation-system',
    label: 'Regras IBJJF',
    shortLabel: 'IBJJF',
    icon: Scale,
    group: 'tatame',
    roles: ['admin', 'teacher', 'student'],
  },
  {
    id: 'contact',
    label: 'Contato & Localização',
    shortLabel: 'Contato',
    icon: Mail,
    group: 'tatame',
    roles: ['admin', 'teacher', 'student'],
  },
  {
    id: 'landing',
    label: 'Site da Academia',
    shortLabel: 'Site',
    icon: Globe,
    group: 'tatame',
    roles: ['admin', 'teacher', 'student'],
  },
];

export function getDefaultTabForRole(role: UserRole): string {
  if (role === 'admin' || role === 'teacher') return 'dashboard';
  return 'my-journey';
}

export function isTabAllowedForRole(tabId: string, role: UserRole): boolean {
  return NAV_ITEMS.some((item) => item.id === tabId && item.roles.includes(role));
}

export function getTabLabel(tabId: string): string {
  return NAV_ITEMS.find((item) => item.id === tabId)?.label ?? 'Distrito61 BJJ';
}

export function getNavItemsForRole(role: UserRole): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function getGroupedNavItemsForRole(
  role: UserRole
): Array<{ group: NavGroupId; label: string; items: NavItemConfig[] }> {
  const items = getNavItemsForRole(role);
  const groupOrder: NavGroupId[] = ['central', 'pessoas', 'financeiro', 'tatame'];

  return groupOrder
    .map((group) => ({
      group,
      label: NAV_GROUP_LABELS[group],
      items: items.filter((item) => item.group === group),
    }))
    .filter((section) => section.items.length > 0);
}

export function getPrimaryMobileNavItems(role: UserRole): NavItemConfig[] {
  return NAV_ITEMS.filter(
    (item) => item.roles.includes(role) && item.mobilePrimaryFor?.includes(role)
  );
}

export function getSecondaryMobileNavItems(role: UserRole): NavItemConfig[] {
  return NAV_ITEMS.filter(
    (item) => item.roles.includes(role) && !item.mobilePrimaryFor?.includes(role)
  );
}

export function getRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Administrador';
  if (role === 'teacher') return 'Professor';
  return 'Aluno';
}
