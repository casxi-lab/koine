// Fallback for unknown routes.

import { MapPinOff } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <EmptyState
      icon={MapPinOff}
      title="页面不存在"
      titleAs="h1"
      className="mt-6"
      action={
        <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
          回到总览
        </Link>
      }
    >
      <span className="break-all font-mono text-xs">{pathname}</span>
    </EmptyState>
  );
}
