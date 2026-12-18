
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/services/api.service';
import { LanguageService } from '../../../../core/services/language.service';
import { ContentPageComponent } from '../../../../shared/components/content-page/content-page.component';
import { BreadcrumbItem } from '../../../../shared/components/breadcrumb/breadcrumb';


interface SitemapMenu {
  menu_id: number;
  name: string;
  href: string;
  target: string;
  child: SitemapMenu[];
}

interface SitemapResponse {
  menus: SitemapMenu[];
  filter_pages: Record<string, string>;
  title: string;
  login_text: string;
  registration_text: string;
  home_text: string;
  category_data: any[];
}

@Component({
  selector: 'app-sitemap',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ContentPageComponent
  ],
  templateUrl: './sitemap.component.html'
})
export class SitemapComponent implements OnInit {

  private api = inject(ApiService);
  private languageService = inject(LanguageService);
  breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', route: '/' },
    { label: 'Sitemap' }
  ];

  sitemapData: SitemapResponse | null = null;

  menus: SitemapMenu[] = [];

  filterPages: Record<string, string> = {};

  categoryData: any[] = [];

  isLoading = true;

  errorMessage = '';

  ngOnInit(): void {
    this.getSitemap();
  }

  /**
   * Get sitemap data from API.
   */
  getSitemap(): void {

    this.isLoading = false;

    const language = this.languageService.getCurrentLang() || 'en';
    const isPb = language === 'pb';

    this.api.get<any>(`/front/sitemap/${this.languageService.getCurrentLang()}`).subscribe({
      next: (response: any) => {
        if (response?.success && response.data) {

          this.sitemapData = response.data;

          this.menus = response.data.menus ?? [];

          this.filterPages = response.data.filter_pages ?? {};

          this.categoryData = response.data.category_data ?? [];

        }

        this.isLoading = false;
      },

      error: (error: any) => {

        console.error('Sitemap API error:', error);

        this.errorMessage = 'Unable to load sitemap. Please try again later.';

        this.isLoading = false;
      }
    });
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
