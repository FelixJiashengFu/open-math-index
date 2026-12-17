import {
  BadgeCheck,
  BookOpen,
  Calculator,
  Dices,
  Hash,
  Infinity as InfinityIcon,
  KeyRound,
  Network,
  Shapes,
  Sigma,
  Sparkles,
  Target,
  Variable,
  Waves,
  Workflow,
} from 'lucide-react';

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
> = {
  Hash,
  Variable,
  Shapes,
  Infinity: InfinityIcon,
  Waves,
  Calculator,
  Target,
  Dices,
  Network,
  BadgeCheck,
  KeyRound,
  Workflow,
  Sparkles,
  BookOpen,
  Sigma,
};

export function DomainIcon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] || Sigma;
  return <Icon className={className} aria-hidden="true" />;
}
