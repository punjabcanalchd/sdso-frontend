
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/services/api.service';
import { LanguageService } from '../../../../core/services/language.service';
import { ContentPageComponent } from '../../../../shared/components/content-page/content-page.component';
import { BreadcrumbItem } from '../../../../shared/components/breadcrumb/breadcrumb';


interface SitemapMenuPayload {
  menu_id: number;
  name: string;
  href: string;
  target: string;
  child?: SitemapCollection<SitemapMenuPayload> | null;
}

interface SitemapMenu {
  menu_id: number;
  name: string;
  href: string;
  target: string;
  child: SitemapMenu[];
}

interface SitemapCategory {
  template_id: number;
  public_id?: string;
  encrypted_id?: string;
  name: string;
  category_description?: {
    message?: string;
  };
}

type SitemapCollection<T> = T[] | Record<string, T>;

interface SitemapResponse {
  menus?: SitemapCollection<SitemapMenuPayload> | null;
  filter_pages?: SitemapCollection<string> | null;
  title?: string;
  login_text?: string;
  registration_text?: string;
  home_text?: string;
  category_data?: SitemapCollection<SitemapCategory> | null;
}

interface SitemapApiResponse {
  success: boolean;
  data?: SitemapResponse;
}

@Component({
  selector: 'app-sitemap',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ContentPageComponent
  ],
  templateUrl: './sitemap.component.html',
  styleUrl: './sitemap.component.scss'
})
export class SitemapComponent implements OnInit {

  private api = inject(ApiService);
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);
  breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', route: '/' },
    { label: 'Sitemap' }
  ];

  sitemapData: SitemapResponse | null = null;

  menus: SitemapMenu[] = [];

  filterPages: SitemapCollection<string> = {};

  categoryData: SitemapCategory[] = [];

  isLoading = true;

  errorMessage = '';

  get pageTitle(): string {
    const title = this.sitemapData?.title?.trim();
    return title && !/^\d+$/.test(title) ? title : 'Explore Our Website';
  }

  ngOnInit(): void {
    this.getSitemap();
  }

  /**
   * Get sitemap data from API.
   */
  getSitemap(): void {

    this.isLoading = true;

    const language = this.languageService.getCurrentLang() || 'en';

    this.api.get<SitemapApiResponse>(`/front/sitemap/${language}`).subscribe({
      next: (response) => {
        if (response?.success && response.data) {

          this.sitemapData = response.data;

          this.menus = this.normalizeMenus(response.data.menus);

          this.filterPages = response.data.filter_pages ?? {};

          this.categoryData = this.toValues(response.data.category_data);

        }

        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error: any) => {

        console.error('Sitemap API error:', error);

        this.errorMessage = 'Unable to load sitemap. Please try again later.';

        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private normalizeMenus(menus?: SitemapCollection<SitemapMenuPayload> | null): SitemapMenu[] {
    return this.toValues(menus).map(menu => ({
      ...menu,
      target: menu.target?.includes('_blank') ? '_blank' : menu.target,
      child: this.normalizeMenus(menu.child)
    }));
  }

  private toValues<T>(collection?: SitemapCollection<T> | null): T[] {
    return Array.isArray(collection) ? collection : Object.values(collection ?? {});
  }

  getCategoryRoute(category: SitemapCategory): string[] {
    const categoryId = category.encrypted_id || category.public_id || category.template_id;
    return [
      '/noticeboard',
      this.languageService.getCurrentLang() || 'en',
      String(categoryId)
    ];
  }

  /**
   * Check whether URL is external.
   */
  isExternalLink(url: string): boolean {

    return /^https?:\/\//i.test(url);
  }

  /**
   * Return menu URL.
   */
  getMenuUrl(url: string): string {

    return url || '/';
  }

  /**
   * Track menu by ID.
   */
  trackByMenuId(index: number, menu: SitemapMenu): number {

    return menu.menu_id;
  }

  /**
   * Track pages.
   */
  trackByPage(index: number, page: { title: string; slug: string }): string {

    return page.slug;
  }

  get objectKeys(): (obj: object) => string[] {
    return Object.keys;
  }

  get additionalPages(): { title: string; slug: string }[] {

    return Object.entries(this.filterPages).map(([title, slug]) => ({
      title,
      slug
    }));
  }
}
