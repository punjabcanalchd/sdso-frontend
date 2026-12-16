import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, combineLatest, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap, takeUntil } from 'rxjs/operators';
import { ApiService } from '../../../../core/services/api.service';
import { LanguageService } from '../../../../core/services/language.service';
import { BreadcrumbItem } from '../../../../shared/components/breadcrumb/breadcrumb';
import { ContentPageComponent } from '../../../../shared/components/content-page/content-page.component';

export type SearchResultType = 'all' | 'page' | 'notice' | 'category' | 'gallery' | 'link';

export interface SearchResultItem {
  id: string;
  type: Exclude<SearchResultType, 'all'>;
  type_label: string;
  title: string;
  snippet: string;
  url: string;
  external: boolean;
  category_name?: string | null;
  category_url?: string | null;
  date?: string | null;
}

export interface SearchCounts {
  all: number;
  page: number;
  notice: number;
  category: number;
  gallery: number;
  link: number;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

interface SearchApiResponse {
  success: boolean;
  message?: string;
  data?: {
    query: string;
    language: string;
    active_type: SearchResultType;
    total: number;
    counts: SearchCounts;
    results: SearchResultItem[];
  };
}

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ContentPageComponent],
  templateUrl: './search-component.html',
  styleUrls: ['./search-component.scss']
})
export class SearchComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly languageService = inject(LanguageService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  private readonly retryTrigger$ = new Subject<void>();

  searchQuery = '';
  searchInput = '';
  activeType: SearchResultType = 'all';
  isLoading = false;
  errorMessage = '';

  allResults: SearchResultItem[] = [];
  counts: SearchCounts = {
    all: 0,
    page: 0,
    notice: 0,
    category: 0,
    gallery: 0,
    link: 0,
  };

  get isPb(): boolean {
    return this.languageService.getCurrentLang() === 'pb';
  }

  get pageTitle(): string {
    return this.isPb ? 'ਖੋਜ ਨਤੀਜੇ' : 'Search Results';
  }

  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: this.isPb ? 'ਮੁੱਖ ਪੰਨਾ' : 'Home', route: this.isPb ? '/pb' : '/' },
      { label: this.isPb ? 'ਖੋਜ' : 'Search' },
    ];
  }

  get filteredResults(): SearchResultItem[] {
    if (this.activeType === 'all') {
      return this.allResults;
    }
    return this.allResults.filter(item => item.type === this.activeType);
  }

  get filterOptions(): Array<{ key: SearchResultType; label: string; count: number }> {
    const pb = this.isPb;
    const allTabs: Array<{ key: SearchResultType; label: string; count: number }> = [
      { key: 'all', label: pb ? 'ਸਾਰੇ' : 'All', count: this.counts.all },
      { key: 'page', label: pb ? 'ਪੰਨੇ' : 'Pages', count: this.counts.page },
      { key: 'notice', label: pb ? 'ਨੋਟਿਸ ਬੋਰਡ' : 'Notices', count: this.counts.notice },
      { key: 'category', label: pb ? 'ਮਹੱਤਵਪੂਰਨ ਲਿੰਕ' : 'Important Links', count: this.counts.category },
      { key: 'gallery', label: pb ? 'ਗੈਲਰੀ' : 'Gallery', count: this.counts.gallery },
      { key: 'link', label: pb ? 'ਸੈਕਸ਼ਨ' : 'Sections', count: this.counts.link },
    ];

    return allTabs.filter(tab => tab.key === 'all' || tab.count > 0);
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const langParam = params.get('lang') || this.route.parent?.snapshot.paramMap.get('lang');
        if (langParam && this.languageService.isValidLanguage(langParam)) {
          if (this.languageService.getCurrentLang() !== langParam) {
            this.languageService.setLanguage(langParam);
          }
        }
      });

    combineLatest([
      this.route.queryParams.pipe(
        map(params => (params['q'] || '').toString().trim()),
        distinctUntilChanged()
      ),
      this.languageService.currentLang$.pipe(distinctUntilChanged()),
    ])
      .pipe(
        takeUntil(this.destroy$),
        switchMap(([query, lang]) => this.fetchSearchResults(query, lang))
      )
      .subscribe();

    this.retryTrigger$
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => this.fetchSearchResults(this.searchQuery, this.languageService.getCurrentLang()))
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onLocalSearch(newQuery: string): void {
    const trimmed = (newQuery || '').trim();
    if (!trimmed) {
      this.clearSearch();
      return;
    }

    this.searchInput = trimmed;

    if (trimmed === this.searchQuery && this.errorMessage) {
      this.retrySearch();
      return;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: trimmed },
      queryParamsHandling: 'merge'
    });
  }

  clearSearch(): void {
    this.searchInput = '';
    this.searchQuery = '';
    this.activeType = 'all';
    this.allResults = [];
    this.resetCounts();
    this.errorMessage = '';

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null },
      queryParamsHandling: 'merge'
    });
  }

  setFilter(type: SearchResultType): void {
    this.activeType = type;
    this.cdr.markForCheck();
  }

  retrySearch(): void {
    if (!this.searchQuery) {
      return;
    }
    this.retryTrigger$.next();
  }

  highlightParts(text: string): HighlightSegment[] {
    if (!text) {
      return [];
    }

    const terms = Array.from(
      new Set(
        this.searchQuery
          .trim()
          .split(/\s+/)
          .filter(Boolean)
      )
    );

    if (!terms.length) {
      return [{ text, match: false }];
    }

    const escaped = terms
      .sort((a, b) => b.length - a.length)
      .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const segments: HighlightSegment[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ text: text.slice(lastIndex, match.index), match: false });
      }
      segments.push({ text: match[0], match: true });
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      segments.push({ text: text.slice(lastIndex), match: false });
    }

    return segments.length ? segments : [{ text, match: false }];
  }

  typeIcon(type: SearchResultItem['type']): string {
    switch (type) {
      case 'page':
        return 'bi-file-earmark-text';
      case 'notice':
        return 'bi-megaphone';
      case 'category':
        return 'bi-link-45deg';
      case 'gallery':
        return 'bi-images';
      case 'link':
      default:
        return 'bi-compass';
    }
  }

  private fetchSearchResults(query: string, lang: string) {
    this.searchQuery = query;
    this.searchInput = query;
    this.errorMessage = '';

    if (!query) {
      this.isLoading = false;
      this.allResults = [];
      this.activeType = 'all';
      this.resetCounts();
      this.cdr.markForCheck();
      return of(null);
    }

    this.isLoading = true;
    this.cdr.markForCheck();

    const resolvedLang = lang === 'pb' ? 'pb' : 'en';

    return this.api.get<SearchApiResponse>(`/front/search/${resolvedLang}`, { q: query }).pipe(
      map((res) => {
        this.isLoading = false;

        if (res?.success && res.data) {
          this.allResults = res.data.results || [];
          this.counts = res.data.counts || this.computeCounts(this.allResults);
          if (this.activeType !== 'all' && (this.counts[this.activeType] ?? 0) === 0) {
            this.activeType = 'all';
          }
        } else {
          this.allResults = [];
          this.resetCounts();
          this.errorMessage = res?.message || (this.isPb ? 'ਖੋਜ ਨਤੀਜੇ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕੇ।' : 'Unable to load search results.');
        }

        this.cdr.markForCheck();
        return res;
      }),
      catchError((err) => {
        console.error('Search API error:', err);
        this.isLoading = false;
        this.allResults = [];
        this.resetCounts();
        this.errorMessage = this.isPb
          ? 'ਖੋਜ ਕਰਦੇ ਸਮੇਂ ਤਕਨੀਕੀ ਸਮੱਸਿਆ ਆਈ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।'
          : 'Unable to complete search right now. Please try again.';
        this.cdr.markForCheck();
        return of(null);
      })
    );
  }

  private resetCounts(): void {
    this.counts = {
      all: 0,
      page: 0,
      notice: 0,
      category: 0,
      gallery: 0,
      link: 0,
    };
  }

  private computeCounts(items: SearchResultItem[]): SearchCounts {
    const counts: SearchCounts = {
      all: items.length,
      page: 0,
      notice: 0,
      category: 0,
      gallery: 0,
      link: 0,
    };

    for (const item of items) {
      if (item.type in counts) {
        counts[item.type]++;
      }
    }

    return counts;
  }
}
