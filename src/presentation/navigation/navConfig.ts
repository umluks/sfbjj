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

export type NavGroupId = 'principal' | 'gestao' | 'ensino' | 'institucional';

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
  principal: 'Principal',
  gestao: 'Gestão',
  ensino: 'Tatame & Ensino',
  institucional: 'Academia',
};

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Visão Geral',
    shortLabel: 'Início',
    icon: LayoutDashboard,
    group: 'principal',
    roles: ['admin'],
    mobilePrimaryFor: ['admin'],
  },
  {
    id: 'profile',
    label: 'Meu Perfil',
    shortLabel: 'Perfil',
    icon: User,
    group: 'principal',
    roles: ['admin', 'teacher', 'student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'my-journey',
    label: 'Minha Jornada',
    shortLabel: 'Jornada',
    icon: Trophy,
    group: 'principal',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'my-attendance',
    label: 'Minha Frequência',
    shortLabel: 'Frequência',
    icon: ClipboardCheck,
    group: 'principal',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'my-graduations',
    label: 'Minhas Graduações',
    shortLabel: 'Graduações',
    icon: Award,
    group: 'principal',
    roles: ['student'],
    mobilePrimaryFor: ['student'],
  },
  {
    id: 'students',
    label: 'Alunos',
    shortLabel: 'Alunos',
    icon: Users,
    group: 'gestao',
    roles: ['admin', 'teacher'],
    mobilePrimaryFor: ['admin', 'teacher'],
  },
  {
    id: 'attendance-report',
    label: 'Frequência',
    shortLabel: 'Frequência',
    icon: ClipboardCheck,
    group: 'gestao',
    roles: ['admin', 'teacher'],
    mobilePrimaryFor: ['admin', 'teacher'],
  },
  {
    id: 'batch-graduation',
    label: 'Graduações & Diplomas',
    shortLabel: 'Graduações',
    icon: Award,
    group: 'gestao',
    roles: ['admin'],
  },
  {
    id: 'teachers',
    label: 'Equipe & Professores',
    shortLabel: 'Equipe',
    icon: Shield,
    group: 'gestao',
    roles: ['admin', 'teacher'],
  },
  {
    id: 'financial',
    label: 'Financeiro',
    shortLabel: 'Financeiro',
    icon: DollarSign,
    group: 'gestao',
    roles: ['admin'],
    mobilePrimaryFor: ['admin'],
  },
  {
    id: 'schedule',
    label: 'Horários & Unidades',
    shortLabel: 'Horários',
    icon: Calendar,
    group: 'ensino',
    roles: ['admin', 'teacher', 'student'],
    mobilePrimaryFor: ['teacher'],
  },
  {
    id: 'techniques',
    label: 'Currículo de Técnicas',
    shortLabel: 'Técnicas',
    icon: BookOpen,
    group: 'ensino',
    roles: ['admin', 'teacher', 'student'],
    mobilePrimaryFor: ['teacher'],
  },
  {
    id: 'graduation-system',
    label: 'Regras IBJJF',
    shortLabel: 'IBJJF',
    icon: Scale,
    group: 'ensino',
    roles: ['admin', 'teacher', 'student'],
  },
  {
    id: 'contact',
    label: 'Contato',
    shortLabel: 'Contato',
    icon: Mail,
    group: 'institucional',
    roles: ['admin', 'teacher', 'student'],
  },
  {
    id: 'landing',
    label: 'Site da Academia',
    shortLabel: 'Site',
    icon: Globe,
    group: 'institucional',
    roles: ['admin', 'teacher', 'student'],
  },
];

export function getDefaultTabForRole(role: UserRole): string {
  if (role === 'admin') return 'dashboard';
  if (role === 'teacher') return 'schedule';
  return 'profile';
}

export function isTabAllowedForRole(tabId: string, role: UserRole): boolean {
  return NAV_ITEMS.some((item) => item.id === tabId && item.roles.includes(role));
}

export function getTabLabel(tabId: string): string {
  return NAV_ITEMS.find((item) => item.id === tabId)?.label ?? 'SFBJJ';
}

export function getNavItemsForRole(role: UserRole): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function getGroupedNavItemsForRole(
  role: UserRole
): Array<{ group: NavGroupId; label: string; items: NavItemConfig[] }> {
  const items = getNavItemsForRole(role);
  const groupOrder: NavGroupId[] = ['principal', 'gestao', 'ensino', 'institucional'];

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
