'use client';

import { useState, useEffect, useRef } from 'react';
import { Check, ChevronsUpDown, Loader2, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/lib/api';

interface City {
  name: string;
  adminName?: string;
  countryCode: string;
  countryName: string;
  population?: number;
  displayName: string;
}

interface CityAutocompleteProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  emptyText?: string;
  searchingText?: string;
  countryCode?: string;
}

export function CityAutocomplete({
  value = '',
  onValueChange,
  placeholder = 'Select city...',
  disabled = false,
  className,
  emptyText = 'No city found.',
  searchingText = 'Searching...',
  countryCode,
}: CityAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const searchCities = async () => {
      if (!debouncedSearch || debouncedSearch.length < 2) {
        setCities([]);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();
      setIsLoading(true);

      try {
        const params = new URLSearchParams({
          query: debouncedSearch,
          maxResults: '10',
        });

        if (countryCode) {
          params.append('countryCode', countryCode);
        }

        const response = await api.get<City[]>(
          `/cities/search?${params.toString()}`,
          {
            signal: abortControllerRef.current.signal,
          },
        );

        setCities(response.data);
      } catch (error: unknown) {
        if (
          error instanceof Error &&
          error.name !== 'AbortError' &&
          error.name !== 'CanceledError'
        ) {
          console.error('Failed to search cities:', error);
          setCities([]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    searchCities();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [debouncedSearch, countryCode]);

  const handleSelect = (cityDisplayName: string) => {
    onValueChange(cityDisplayName);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'w-full justify-between h-10 sm:h-12 text-sm sm:text-base',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <MapPin className="h-4 w-4 shrink-0" />
            {value || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={placeholder}
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList>
            {isLoading && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="ml-2 text-sm text-muted-foreground">
                  {searchingText}
                </span>
              </div>
            )}
            {!isLoading && searchQuery.length >= 2 && cities.length === 0 && (
              <CommandEmpty>{emptyText}</CommandEmpty>
            )}
            {!isLoading && cities.length > 0 && (
              <CommandGroup>
                {cities.map((city, index) => (
                  <CommandItem
                    key={`${city.displayName}-${index}`}
                    value={city.displayName}
                    onSelect={(currentValue) => {
                      handleSelect(currentValue);
                    }}
                    className="cursor-pointer hover:bg-accent"
                  >
                    <div className="flex items-start gap-2 w-full">
                      <Check
                        className={cn(
                          'h-4 w-4 shrink-0 mt-0.5',
                          value === city.displayName ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-medium truncate text-sm">
                          {city.name}
                        </span>
                        {(city.adminName || city.countryName) && (
                          <span className="text-xs text-muted-foreground truncate">
                            {[city.adminName, city.countryName]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
