import type { PropsWithChildren } from 'react';
import { NavLink, useMatch } from 'react-router-dom';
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
  return (
    <NavLink
      to={href}
      aria-current={isDetail ? 'page' : undefined}
      end={href === '/'}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          className,
          (isActive || isDetail) &&
            'bg-ember/10 text-ember'
        )
      }
    >
      {children ?? name}
    </NavLink>
  );
}
