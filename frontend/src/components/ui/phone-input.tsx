'use client';

import * as React from 'react';
import { COUNTRIES, CountryInfo, normalizePhoneNumber } from '@/lib/constants/countries';
import { ChevronDown, Search, Phone } from 'lucide-react';

interface PhoneInputProps {
  value: string;
  onChange: (fullE164: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  autoFocus?: boolean;
}

export function InternationalPhoneInput({
  value,
  onChange,
  placeholder = '98765 43210',
  className = '',
  required = false,
  autoFocus = false,
}: PhoneInputProps) {
  const [selectedCountry, setSelectedCountry] = React.useState<CountryInfo>(() => {
    if (value && value.startsWith('+')) {
      const match = COUNTRIES.find(c => value.startsWith(c.dialCode));
      if (match) return match;
    }
    return COUNTRIES[0]; // Default India (+91)
  });

  const [digits, setDigits] = React.useState<string>(() => {
    if (value && value.startsWith('+')) {
      const match = COUNTRIES.find(c => value.startsWith(c.dialCode));
      if (match) {
        return value.slice(match.dialCode.length);
      }
      return value.slice(1);
    }
    return value || '';
  });

  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Sync external value changes
  React.useEffect(() => {
    if (value && value.startsWith('+')) {
      const match = COUNTRIES.find(c => value.startsWith(c.dialCode));
      if (match && match.code !== selectedCountry.code) {
        setSelectedCountry(match);
        setDigits(value.slice(match.dialCode.length));
      }
    }
  }, [value]);

  // Click outside to close dropdown
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCountrySelect = (country: CountryInfo) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearch('');
    const full = `${country.dialCode}${digits.replace(/\D/g, '')}`;
    onChange(full);
  };

  const handleDigitsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d\s\-]/g, '');
    const cleanDigits = raw.replace(/\D/g, '');
    setDigits(raw);
    const full = `${selectedCountry.dialCode}${cleanDigits}`;
    onChange(full);
  };

  const filteredCountries = COUNTRIES.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dialCode.includes(search) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative flex items-center ${className}`} ref={dropdownRef}>
      {/* Country Dial Code Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 h-11 bg-white border border-r-0 border-[#E5E1D8] rounded-l-xl hover:bg-[#FDFBF7] transition-colors text-[#14213D] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#C89B3C] shrink-0"
        title="Select Country Code"
      >
        <span className="text-base leading-none">{selectedCountry.flag}</span>
        <span className="font-mono text-[#C89B3C]">{selectedCountry.dialCode}</span>
        <ChevronDown className={`h-3 w-3 text-[#647084] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Main Digit Input Field */}
      <div className="relative flex-1">
        <input
          type="tel"
          value={digits}
          onChange={handleDigitsChange}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          className="w-full h-11 px-3 bg-white border border-[#E5E1D8] rounded-r-xl text-[#14213D] placeholder:text-[#647084] font-mono text-sm focus:outline-none focus:ring-1 focus:ring-[#C89B3C] focus:border-[#C89B3C] transition-all"
        />
      </div>

      {/* Searchable Country Dropdown Modal/List */}
      <div className="relative">
      {isOpen && (
        <div className="absolute top-2 left-0 z-50 w-72 max-h-72 bg-white border border-[#E5E1D8] rounded-2xl shadow-xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-2 border-b border-[#E5E1D8] bg-[#FDFBF7] sticky top-0 z-10 flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#647084] ml-1.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country or code..."
              className="w-full bg-transparent text-[#14213D] text-xs placeholder:text-[#647084] focus:outline-none"
              autoFocus
            />
          </div>

          <div className="overflow-y-auto divide-y divide-[#E5E1D8] flex-1">
            {filteredCountries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleCountrySelect(c)}
                className={`w-full flex items-center justify-between p-2.5 text-xs text-left transition-colors hover:bg-[#FDFBF7] ${
                  selectedCountry.code === c.code ? 'bg-[#FDFBF7] text-[#C89B3C] font-semibold' : 'text-[#14213D]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{c.flag}</span>
                  <span className="truncate max-w-[140px]">{c.name}</span>
                </div>
                <span className="font-mono text-[11px] text-[#647084]">{c.dialCode}</span>
              </button>
            ))}
            {filteredCountries.length === 0 && (
              <div className="p-4 text-center text-xs text-[#647084]">No countries found.</div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
