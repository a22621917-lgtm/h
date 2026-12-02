import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  RotateCcw,
  Scale,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import {
  DOC_SECTIONS,
  FULL_README_MARKDOWN,
  TERMS_OF_USE_MARKDOWN,
} from './data/readmeContent';

type ViewMode = 'full' | 'terms' | 'editor';

const REPO_URL = 'https://github.com/na8526130-cell/r-';

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [markdown, setMarkdown] = useState<string>(FULL_README_MARKDOWN);
  const [viewMode, setViewMode] = useState<ViewMode>('full');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>('overview');
  const [copiedKey, setCopiedKey] = useState<'readme' | 'terms' | null>(null);

  const isModified = markdown !== FULL_README_MARKDOWN;

  const stats = useMemo(() => {
    const target = viewMode === 'terms' ? TERMS_OF_USE_MARKDOWN : markdown;
    const lines = target.split('\n').length;
    const chars = Array.from(target).length;
    return { lines, chars };
  }, [markdown, viewMode]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter((sec) => sec.label.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleCopy = async (kind: 'readme' | 'terms') => {
    const payload = kind === 'terms' ? TERMS_OF_USE_MARKDOWN : markdown;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const scrollToSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    if (sectionId === 'terms' && viewMode === 'editor') {
      setViewMode('terms');
      return;
    }
    if (viewMode !== 'full') {
      setViewMode('full');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const displayedMarkdown =
    viewMode === 'terms' ? TERMS_OF_USE_MARKDOWN : markdown;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('overview');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            MIST Documentation
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              概要・機能
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sites')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              対応サイト
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('deploy')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              環境変数・デプロイ
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSectionId('terms');
                setViewMode('terms');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              利用規約
            </button>
          </nav>

          {/* Zone 3: 1 primary action button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('readme')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              {copiedKey === 'readme' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>コピーしました</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>README.md をコピー</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 lg:py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Navigation Sidebar */}
          <aside className="w-full lg:w-[260px] shrink-0 lg:sticky lg:top-20 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">
                  対象リポジトリ
                </p>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-rose-700 transition-colors break-all"
                >
                  <span>na8526130-cell/r-</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </a>
                <p className="text-xs text-slate-500 pt-0.5">
                  全16外部サイト · おかず共有 · 全12条規約
                </p>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="本文・目次を検索..."
                  aria-label="本文・目次を検索"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1 border-t border-slate-100 pt-3">
                <p className="px-2 pb-1 text-xs font-semibold text-slate-500">
                  セクション目次
                </p>
                {filteredSections.length > 0 ? (
                  filteredSections.map((section) => {
                    const isActive = activeSectionId === section.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-slate-900 text-white font-medium'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate">{section.label}</span>
                      </button>
                    );
                  })
                ) : (
                  <p className="px-2 py-2 text-xs text-slate-400">
                    一致する見出しがありません（本文をハイライト検索中）
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => triggerDownload('README.md', markdown)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>README.md を保存</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload('TERMS_OF_USE.md', TERMS_OF_USE_MARKDOWN)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span>利用規約単体を保存</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Document Workbench */}
          <main className="min-w-0 flex-1 space-y-4">
            {/* Workspace Toolbar */}
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100">
                <button
                  type="button"
                  onClick={() => setViewMode('full')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'full'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>全体プレビュー</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('terms')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'terms'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span>利用規約のみ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('editor')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'editor'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Markdown 編集
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500 tabular-nums">
                <span>
                  {stats.lines.toLocaleString('ja-JP')} 行 ·{' '}
                  {stats.chars.toLocaleString('ja-JP')} 文字
                </span>
                {viewMode === 'terms' && (
                  <button
                    type="button"
                    onClick={() => handleCopy('terms')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedKey === 'terms' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>規約をコピー済み</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>規約のみコピー</span>
                      </>
                    )}
                  </button>
                )}
                {isModified && (
                  <button
                    type="button"
                    onClick={() => setMarkdown(FULL_README_MARKDOWN)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>初期状態に戻す</span>
                  </button>
                )}
              </div>
            </div>

            {/* Main Document Surface */}
            {viewMode === 'editor' ? (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-slate-600">
                    README.md (GitHub Flavored Markdown)
                  </span>
                  <span className="text-xs text-slate-500">
                    編集内容は即座にプレビューへ反映されます
                  </span>
                </div>
                <textarea
                  value={markdown}
                  onChange={(e) => setMarkdown(e.target.value)}
                  spellCheck={false}
                  aria-label="README.md Markdown エディタ"
                  className="w-full min-h-[72vh] p-5 font-mono text-[13px] leading-6 text-slate-800 bg-white focus:outline-none resize-y"
                />
              </div>
            ) : (
              <article className="rounded-xl border border-slate-200 bg-white px-6 py-8 sm:px-10 sm:py-10">
                <MarkdownRenderer
                  markdown={displayedMarkdown}
                  searchQuery={searchQuery}
                />
              </article>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
