import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { RefreshCw, Globe } from 'lucide-react';
import { allowedNavigation } from '@/pages/admin/navigation';
import { useAdminAuth } from '@/pages/admin/AdminAuthProvider';

export type AdminCommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefresh: () => void;
};

export default function AdminCommandPalette({
  open,
  onOpenChange,
  onRefresh,
}: AdminCommandPaletteProps) {
  const navigate = useNavigate();
  const { isAdmin, can } = useAdminAuth();
  const { pages, create, shortcuts } = allowedNavigation(isAdmin, can);
  const groups = [
    { heading: 'Pages', items: pages },
    { heading: 'Create', items: create },
    { heading: 'Shortcuts', items: shortcuts },
  ].filter((group) => group.items.length);
  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        aria-label="Search pages and actions"
        placeholder="Search pages and actions…"
        className="pr-9"
      />
      <CommandList className="max-h-[min(60dvh,28rem)] overscroll-contain">
        <CommandEmpty>No matching pages or actions.</CommandEmpty>
        {groups.map(({ heading, items }) => (
          <CommandGroup key={heading} heading={heading}>
            {items.map(({ url, title, icon: Icon }) => (
              <CommandItem
                key={url}
                value={title}
                className="cursor-pointer gap-3 rounded-lg"
                onSelect={() => run(() => navigate(url))}
              >
                <Icon className="text-muted-foreground" /> {title}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Tools">
          <CommandItem value="Refresh data" onSelect={() => run(onRefresh)}>
            <RefreshCw className="mr-3 text-muted-foreground" /> Refresh data
          </CommandItem>
          <CommandItem
            value="Open website"
            onSelect={() => run(() => window.open('/', '_blank', 'noopener'))}
          >
            <Globe className="mr-3 text-muted-foreground" /> Open website
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
