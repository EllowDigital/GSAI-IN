import type { PropsWithChildren } from 'react';
import { Link, useMatch } from 'react-router-dom';
import { cn } from '@/lib/utils';

type NavLinkItemProps = PropsWithChildren<{
  href: string;
  name: string;
  className: string;
  onClick?: () => void;
}>;

export function NavLinkItem({
  href,
  name,
  className,
  onClick,
  children,
}: NavLinkItemProps) {
  const article = useMatch('/blog/:id');
  const event = useMatch('/event/:id');
  const isDetail =
    (href === '/blogs' && !!article) || (href === '/events' && !!event);
  const match = useMatch({ path: href, end: href === '/' });
  return (
    <Link
      to={href}
      aria-current={isDetail || match ? 'page' : undefined}
      onClick={onClick}
      className={cn(className, (match || isDetail) && 'bg-ember/10 text-ember')}
    >
      {children ?? name}
    </Link>
  );
}
