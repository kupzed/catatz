'use client';

import * as React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { updateUserPreferences } from '@/actions/preference-action';
import { toast } from 'sonner';
import { useTranslation } from '@/i18n/use-translation';

interface DarkmodeToggleProps {
  initialTheme?: string;
  persistPreference?: boolean;
}

export function DarkmodeToggle({
  initialTheme,
  persistPreference = true,
}: DarkmodeToggleProps) {
  const { theme, setTheme } = useTheme();
  const { dict } = useTranslation();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
      if (initialTheme && theme !== initialTheme) {
        setTheme(initialTheme);
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleThemeChange = async (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);

    if (!persistPreference) {
      return;
    }

    try {
      const res = await updateUserPreferences({ theme: newTheme });
      if (!res.success) {
        toast.error(res.error || dict.theme.saveFailed);
      }
    } catch (err) {
      console.error('Error updating theme preference:', err);
    }
  };

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        disabled
        className="w-9 h-9"
      >
        <Sun className="h-4 w-4" />
        <span className="sr-only">{dict.theme.toggle}</span>
      </Button>
    );
  }

  const Icon = {
    light: Sun,
    dark: Moon,
    system: Monitor,
  }[theme as 'light' | 'dark' | 'system'] || Sun;

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              id="darkmode-toggle"
              className="w-9 h-9"
            >
              <Icon className="h-4 w-4 transition-all" />
              <span className="sr-only">{dict.theme.toggle}</span>
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">{dict.theme.select}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleThemeChange('light')}>
          <Sun className="mr-2 h-4 w-4" />
          <span>{dict.theme.light}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleThemeChange('dark')}>
          <Moon className="mr-2 h-4 w-4" />
          <span>{dict.theme.dark}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleThemeChange('system')}>
          <Monitor className="mr-2 h-4 w-4" />
          <span>{dict.theme.system}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

