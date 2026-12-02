'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { Menu, X, ChevronDown, LayoutGrid, Search } from 'lucide-react';
import BrandMark from './BrandMark';
import { toolIcon } from '@/components/tool-icons';
import { SITE_NAME } from '@/lib/site';
import LanguageSwitcher from './LanguageSwitcher';
import ToolsModal from './ToolsModal';
import { useT } from '@/i18n/I18nProvider';
import type { NavCategory, NavData } from '@/i18n/nav';

/** Columns for a menu: wide grids for long categories, so every tool fits on screen. */
const menuColumns = (count: number) => (count > 8 ? 3 : count > 4 ? 2 : 1);
const COLUMN_WIDTH = 288;

function DropdownMenu({ category }: { category: NavCategory }) {
  const tools = category.tools;
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const columns = menuColumns(tools.length);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Place the panel under its button but inside the window: as wide as its
  // columns need, shifted left when it would run off the right edge, and never
  // taller than the space below the header.
  const show = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) {
      const vw = document.documentElement.clientWidth;
      const width = Math.min(columns * COLUMN_WIDTH + 16, vw - 32);
      const left = Math.max(16, Math.min(r.left, vw - width - 16));
      setPlace({ top: r.bottom, left, width, maxHeight: window.innerHeight - r.bottom - 24 });
    }
    setOpen(true);
  };

  const label = category.shortLabel;

  return (
    <div ref={ref} onMouseEnter={show} onMouseLeave={() => setOpen(false)}>
      <button
        ref={button}
        onClick={() => (open ? setOpen(false) : show())}
        aria-expanded={open}
        className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
      >
        {label}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && place && (
        // Fixed inside the header (its containing block, because of the
        // backdrop blur), which starts at the top-left of the window. The top
        // padding is a hover bridge from the button down to the panel.
        <div className="fixed z-50 pt-1.5" style={{ top: place.top, left: place.left, width: place.width }}>
          <div
            className="bg-white border border-border rounded-xl shadow-xl p-2 animate-fade-in overflow-y-auto grid gap-x-1"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, maxHeight: place.maxHeight }}
          >
            {tools.map((tool) => {
              const IconComp = toolIcon(tool.icon);
              return (
                <Link
                  key={tool.slug}
                  href={tool.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors min-w-0"
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${tool.color}12` }}>
                    <IconComp className="w-4 h-4" style={{ color: tool.color }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{tool.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{tool.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const navCategories = [
  'Organize PDF',
  'Create PDF',
  'Export PDF',
  'Modify PDF',
];

export default function Header({ nav }: { nav: NavData }) {
  const t = useT();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCategory, setMobileCategory] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const byId = (id: string) => nav.categories.find(c => c.id === id)!;

  // Ctrl/⌘ K opens the tool search from any page — the Smallpdf/iLovePDF
  // pattern of reaching any tool in one keystroke.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Register the minimal service worker (public/sw.js, no caching) so the
  // browser can offer SlatePDF as an installable app. Header renders on
  // every page, so this is the one global mount point that is not layout.tsx.
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href={nav.homeHref} className="flex items-center gap-2.5 group">
            <BrandMark className="w-9 h-9 rounded-lg group-hover:scale-105 transition-transform" />
            <span className="text-xl font-bold tracking-tight text-black">{SITE_NAME}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            <Link
              href={nav.workspace.href}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              {nav.workspace.label}
            </Link>
            {navCategories.map((cat) => (
              <DropdownMenu key={cat} category={byId(cat)} />
            ))}
            <DropdownMenu category={byId('PDF Intelligence')} />
            <Link
              href={nav.hubHref}
              className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              {nav.labels.allTools}
            </Link>
            <Link
              href="/blog"
              className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              {nav.labels.guides}
            </Link>
            <button
              onClick={() => setSearchOpen(true)}
              aria-label={t('Search tools')}
              className="ml-1 inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground bg-muted/70 hover:bg-muted border border-border rounded-lg transition-colors"
            >
              <Search className="w-4 h-4" />
              {t('Search')}
              <kbd className="px-1.5 py-0.5 rounded border border-border bg-white text-[10px] font-semibold text-muted-foreground">Ctrl K</kbd>
            </button>
            <LanguageSwitcher label={nav.labels.language} />
          </nav>

          <div className="flex items-center gap-1 lg:hidden">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label={t('Search tools')}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={nav.labels.menu}
              aria-expanded={mobileOpen}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-white animate-fade-in max-h-[70vh] overflow-y-auto">
          <div className="px-4 py-3 space-y-1">
            <Link
              href={nav.workspace.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              {nav.workspace.label}
            </Link>
            {navCategories.map((cat) => (
              <div key={cat}>
                <button
                  onClick={() => setMobileCategory(mobileCategory === cat ? null : cat)}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
                >
                  {byId(cat).shortLabel}
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileCategory === cat ? 'rotate-180' : ''}`} />
                </button>
                {mobileCategory === cat && (
                  <div className="ml-4 space-y-0.5 mb-1">
                    {byId(cat).tools.map((tool) => (
                      <Link
                        key={tool.slug}
                        href={tool.href}
                        onClick={() => setMobileOpen(false)}
                        className="block px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                      >
                        {tool.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href={nav.hubHref}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              {nav.labels.allTools}
            </Link>
            <Link
              href="/blog"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              {nav.labels.guides}
            </Link>
            <div className="px-3 py-2.5">
              <LanguageSwitcher label={nav.labels.language} />
            </div>
          </div>
        </div>
      )}
      <ToolsModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
