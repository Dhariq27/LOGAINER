import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Check, ChevronDown } from 'lucide-react';

export interface ComboboxOption {
  value: string | number;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeColor?: string;
  icon?: string;
}

interface SearchableComboboxProps {
  label: string;
  placeholder: string;
  options: ComboboxOption[];
  selectedValue: string | number;
  onSelect: (value: any) => void;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export const SearchableCombobox: React.FC<SearchableComboboxProps> = ({
  label,
  placeholder,
  options,
  selectedValue,
  onSelect,
  icon,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((opt) => opt.value === selectedValue);

  const filteredOptions = options.filter((opt) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    const matchLabel = opt.label.toLowerCase().includes(term);
    const matchSub = opt.sublabel ? opt.sublabel.toLowerCase().includes(term) : false;
    const matchBadge = opt.badge ? opt.badge.toLowerCase().includes(term) : false;
    return matchLabel || matchSub || matchBadge;
  });

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % Math.max(1, filteredOptions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + filteredOptions.length) % Math.max(1, filteredOptions.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions.length > 0 && filteredOptions[highlightedIndex]) {
        onSelect(filteredOptions[highlightedIndex].value);
        setIsOpen(false);
        setSearchTerm('');
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchTerm('');
    if (options.length > 0) {
      onSelect(options[0].value);
    }
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-1.5 relative select-none" ref={wrapperRef}>
      <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
        <span className="flex items-center space-x-1.5">
          {icon}
          <span>{label}</span>
        </span>
        {selectedOption && (
          <span className="text-[10px] text-cyan-400 font-mono font-medium">Selected</span>
        )}
      </label>

      {/* Trigger & Search Input */}
      <div
        onClick={() => {
          if (!disabled) {
            setIsOpen(true);
            inputRef.current?.focus();
          }
        }}
        className={`w-full px-3 py-2 rounded-xl bg-slate-900 border transition-all cursor-text flex items-center justify-between gap-2 ${
          isOpen
            ? 'border-cyan-500 ring-1 ring-cyan-500/50 shadow-glow-cyan'
            : 'border-white/10 hover:border-white/20'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div className="flex items-center space-x-2 flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {isOpen ? (
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={selectedOption ? selectedOption.label : placeholder}
              className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none font-medium"
              autoFocus
            />
          ) : (
            <div className="text-xs text-white truncate font-medium flex items-center space-x-1.5">
              {selectedOption ? (
                <>
                  <span>{selectedOption.label}</span>
                  {selectedOption.sublabel && (
                    <span className="text-slate-400 font-normal">({selectedOption.sublabel})</span>
                  )}
                </>
              ) : (
                <span className="text-slate-400">{placeholder}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          {selectedOption && !isOpen && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-cyan-400' : ''}`} />
        </div>
      </div>

      {/* Autocomplete Suggestions Panel Overlay */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-slate-900/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-white/5">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt, idx) => {
              const isSelected = opt.value === selectedValue;
              const isHighlighted = idx === highlightedIndex;

              return (
                <div
                  key={opt.value}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onSelect(opt.value);
                    setIsOpen(false);
                    setSearchTerm('');
                  }}
                  className={`px-3.5 py-2.5 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isHighlighted ? 'bg-cyan-500/15 text-white' : 'text-slate-200 hover:bg-white/5'
                  } ${isSelected ? 'font-semibold text-cyan-300' : ''}`}
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    {opt.icon && <span className="text-sm shrink-0">{opt.icon}</span>}
                    <div className="truncate">
                      <div className="font-medium text-white truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[10px] text-slate-400 font-normal">{opt.sublabel}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0 ml-2">
                    {opt.badge && (
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${opt.badgeColor || 'bg-slate-800 text-slate-300 border-white/10'}`}>
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-4 text-center text-xs text-slate-400">
              No matching suggestions for &ldquo;<span className="text-cyan-300">{searchTerm}</span>&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  );
};
