'use client';

import * as React from 'react';
import { COUNTRIES, CountryInfo } from '@/lib/constants/countries';
import { ChevronDown, Search, Globe } from 'lucide-react';

interface NationalitySelectProps {
  value: string;
  onChange: (nationality: string) => void;
  className?: string;
}

export function NationalitySelect({
  value,
  onChange,
  className = '',
}: NationalitySelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const selectedCountry = COUNTRIES.find(
    c => c.nationality.toLowerCase() === value.toLowerCase() || c.name.toLowerCase() === value.toLowerCase()
  ) || COUNTRIES[0];

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (c: CountryInfo) => {
    onChange(c.nationality);
    setIsOpen(false);
    setSearch('');
  };

  const filtered = COUNTRIES.filter(
    c =>
      c.nationality.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-10 px-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs flex items-center justify-between hover:border-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
      >
        <div className="flex items-center gap-2 truncate">
          <span className="text-base">{selectedCountry.flag}</span>
          <span>{value || selectedCountry.nationality} ({selectedCountry.name})</span>
        </div>
        <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-12 left-0 z-50 w-full bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-64 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-2 border-b border-slate-800 bg-slate-950/80 sticky top-0 z-10 flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400 ml-1.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search nationality..."
              className="w-full bg-transparent text-white text-xs placeholder:text-slate-500 focus:outline-none"
              autoFocus
            />
          </div>

          <div className="overflow-y-auto divide-y divide-slate-800/60 flex-1">
            {filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleSelect(c)}
                className={`w-full flex items-center justify-between p-2.5 text-xs text-left transition-colors hover:bg-slate-800 ${
                  value === c.nationality ? 'bg-emerald-950/60 text-emerald-400 font-semibold' : 'text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{c.flag}</span>
                  <span className="font-medium">{c.nationality}</span>
                  <span className="text-[11px] text-slate-500">({c.name})</span>
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="p-4 text-center text-xs text-slate-500">No nationality found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
