import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription, distinctUntilChanged } from 'rxjs';
import { FrontendPagesService } from './../../pages/frontend-pages/frontend-pages.service';
import { LanguageService } from '../../../../core/services/language.service';
import { SiteSettingsService } from '../../../../core/services/site-settings.service';
import { SharedModule } from '../../../../shared/shared-module';

interface ParsedNoticeContent {
  title?: string;
  description?: string;
  n?: string;
  name?: string;
}

@Component({
  selector: 'app-noticeboard-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, SharedModule],
  templateUrl: './noticeboard-detail.component.html',
  styleUrl: './noticeboard-detail.component.scss',
})
export class NoticeboardDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly pageService = inject(FrontendPagesService);
  private readonly languageService = inject(LanguageService);
  private readonly siteSettingsService = inject(SiteSettingsService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly defaultFallbackBanner = '/assets/images/front/banner/b1.png';

  categoryData: any = null;
  notificationArray: Record<string, any[]> = {};
  noticesList: any[] = [];
  noticeboardData: any = null;
  cid = 0;
  currentId = '';
  currentLanguage = 'en';
  moduleMetaTitle = '';
  bannerUrl = this.defaultFallbackBanner;
  private apiBannerUrl: string | null = null;
  loading = false;
  errorMessage = '';

  private routeSub?: Subscription;
  private langSub?: Subscription;
  private settingsSub?: Subscription;
  private activeRequestSub?: Subscription;
  private isSyncingLanguage = false;

  ngOnInit(): void {
    this.settingsSub = this.siteSettingsService.settings$.subscribe((settings) => {
      if (!this.apiBannerUrl) {
        this.bannerUrl = settings?.default_banner || this.defaultFallbackBanner;
        this.cdr.markForCheck();
      }
    });

    this.routeSub = this.route.paramMap.subscribe((params) => {
      const id = (params.get('id') || '').trim();
      const langParam =
        params.get('language') ||
        params.get('lang') ||
        this.route.parent?.snapshot.paramMap.get('lang');

      if (!id) {
        this.setError('Invalid noticeboard ID.');
        return;
      }

      const language = this.languageService.getLanguageCode(langParam || undefined);
      const shouldReload =
        this.currentId !== id || this.currentLanguage !== language || !this.categoryData;

      this.currentId = id;
      this.currentLanguage = language;

      if (this.languageService.getCurrentLang() !== language) {
        this.isSyncingLanguage = true;
        this.languageService.setLanguage(language);
        this.isSyncingLanguage = false;
      }

      if (shouldReload) {
        this.loadNoticeboard(language, id);
      }
    });

    this.langSub = this.languageService.currentLang$
      .pipe(distinctUntilChanged())
      .subscribe((lang) => {
        if (this.isSyncingLanguage || !this.currentId) {
          return;
        }

        const language = this.languageService.getLanguageCode(lang);
        if (language !== this.currentLanguage) {
          this.currentLanguage = language;
          this.loadNoticeboard(language, this.currentId);
        }
      });
  }

  ngOnDestroy(): void {
    this.activeRequestSub?.unsubscribe();
    this.routeSub?.unsubscribe();
    this.langSub?.unsubscribe();
    this.settingsSub?.unsubscribe();
  }

  getDetailRoute(id: string | number = this.currentId): string[] {
    const lang = this.languageService.getLanguageCode() || this.currentLanguage || 'en';
    return ['/noticeboard', lang, String(id)];
  }

  loadNoticeboard(language: string, id: string): void {
    this.activeRequestSub?.unsubscribe();

this.loading = true;
this.errorMessage = '';
this.cdr.markForCheck();

        this.activeRequestSub = this.pageService
          .getNoticeboard(language, id)
          .subscribe({
            next: (response: any) => {
              if (response?.status && response?.data) {
                this.applyNoticeboardResponse(response.data);
              } else {
                this.noticesList = [];
                this.errorMessage =
                  response?.message || 'Noticeboard not found.';
              }

              this.loading = false;
              this.cdr.markForCheck();
            },

            error: (error) => {
              console.error('Noticeboard API Error:', error);

              this.noticesList = [];
              this.errorMessage = 'Unable to load noticeboard details.';
              this.loading = false;
              this.cdr.markForCheck();
            }
          });
      }

      getCategoryName(): string {
        const languageId = this.languageService.getCurrentLanguageId();
        const description = this.categoryData?.descriptions?.find(
          (item: any) => Number(item.language_id) === Number(languageId)
        );
        const rawMsg = description?.message;
        const parsed = this.parseJsonObject<ParsedNoticeContent>(rawMsg);

        return parsed?.n || parsed?.name || parsed?.title || rawMsg || this.categoryData?.name || '';
      }

  private applyNoticeboardResponse(data: any): void {
      this.categoryData = data.category_data || null;
      this.noticeboardData = data.noticeboard_data || null;
      this.cid = Number(data.cid ?? this.categoryData?.template_id ?? 0) || 0;
      this.moduleMetaTitle = data.module_meta_title || '';
      this.apiBannerUrl = data.banner_url || null;
      this.bannerUrl =
        this.apiBannerUrl ||
        this.siteSettingsService.currentSettings?.default_banner ||
        this.defaultFallbackBanner;

      const rawGrouped = data.notificationarray || {};
      const normalizedGrouped: Record<string, any[]> = {};

      for (const key of Object.keys(rawGrouped)) {
        normalizedGrouped[key] = (rawGrouped[key] || []).map((item: any) =>
          this.normalizeNoticeItem(item)
        );
      }

      this.notificationArray = normalizedGrouped;

      const lookupKey = String(this.categoryData?.template_id ?? this.cid);
      const groupedItems = normalizedGrouped[lookupKey] || normalizedGrouped[String(this.cid)] || [];
      const paginatedItems = Array.isArray(this.noticeboardData?.data)
        ? this.noticeboardData.data.map((item: any) => this.normalizeNoticeItem(item))
        : [];

      this.noticesList = groupedItems.length > 0 ? groupedItems : paginatedItems;
    }

  private normalizeNoticeItem(item: any): any {
      let title = item?.title || '';
      let description = item?.description || '';
      let msg = item?.message || '';

      if (!title && !description && !msg && Array.isArray(item?.descriptions)) {
        const activeLangId = this.languageService.getCurrentLanguageId();
        const matched =
          item.descriptions.find((d: any) => Number(d.language_id) === Number(activeLangId)) ||
          item.descriptions.find((d: any) => Number(d.language_id) === 1) ||
          item.descriptions[0];
        msg = matched?.message || '';
      }

      const parsedMsg = this.parseJsonObject<ParsedNoticeContent>(msg);
      if (parsedMsg) {
        title = parsedMsg.title || title;
        description = parsedMsg.description || description;
      }

      const parsedTitle = this.parseJsonObject<ParsedNoticeContent>(title);
      if (parsedTitle) {
        title = parsedTitle.title || '';
        description = description || parsedTitle.description || '';
      }

      const resolvedTitle = title || item?.name || '';
      const resolvedDescription = description || (!resolvedTitle ? msg : '');

      return {
        ...item,
        title: resolvedTitle,
        description: resolvedDescription,
        message: resolvedDescription || resolvedTitle || msg,
      };
    }

  private parseJsonObject<T>(value: unknown): T | null {
      if (typeof value !== 'string') {
        return null;
      }

      const trimmed = value.trim();
      if (!trimmed.startsWith('{')) {
        return null;
      }

      try {
        const parsed = JSON.parse(trimmed);
        return parsed && typeof parsed === 'object' ? (parsed as T) : null;
      } catch {
        return null;
      }
    }

  onBannerError(): void {
      if (this.bannerUrl !== this.defaultFallbackBanner) {
        this.bannerUrl = this.defaultFallbackBanner;
        this.cdr.markForCheck();
      }
    }

  private setError(message: string): void {
      this.loading = false;
      this.errorMessage = message;
      this.cdr.markForCheck();
    }
  }