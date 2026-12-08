import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { Subject, skip, takeUntil } from 'rxjs';

import { FrontendPagesService } from './frontend-pages.service';
import { LanguageService } from '../../../../core/services/language.service';
import { PageContentComponent } from './../../shared/page-content/page-content.component';

@Component({
  selector: 'app-frontend-pages',
  standalone: true,
  imports: [CommonModule, PageContentComponent],
  templateUrl: './frontend-pages.component.html',
  styleUrl: './frontend-pages.component.scss'
})
export class FrontendPagesComponent implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private pageService = inject(FrontendPagesService);
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);

  private destroy$ = new Subject<void>();
  private currentEncryptedPageId = '';

  pageData: any = null;
  loading = false;
  errorMessage = '';
  languageId = 1;

  ngOnInit(): void {

  this.route.paramMap
    .pipe(takeUntil(this.destroy$))
    .subscribe(params => {

      // Get encrypted page ID
      const encryptedPageId = (params.get('pageId') || '').trim();

      // Get language from URL (:lang) or parent (:lang) route
      const languageParam = params.get('lang') || this.route.parent?.snapshot.paramMap.get('lang');

      if (!encryptedPageId) {
        this.currentEncryptedPageId = '';
        this.pageData = null;
        this.loading = false;
        this.errorMessage = 'Invalid page ID.';
        this.cdr.markForCheck();
        return;
      }

      this.currentEncryptedPageId = encryptedPageId;

      // Resolve language centrally
      const language = this.languageService.getLanguageCode(languageParam);

      this.languageId = this.languageService.getResolvedLanguageId(languageParam);

      // Update selected language if URL language differs
      if (
        languageParam &&
        this.languageService.isValidLanguage(languageParam) &&
        this.languageService.getCurrentLang() !== language
      ) {
        this.languageService.setLanguage(language);
      }

      // Load page
      this.loadPage(language, encryptedPageId);

    });

  this.languageService.currentLang$
    .pipe(skip(1), takeUntil(this.destroy$))
    .subscribe(lang => {
      if (!this.currentEncryptedPageId) {
        return;
      }
      const language = this.languageService.getLanguageCode(lang);
      this.languageId = this.languageService.getResolvedLanguageId(language);
      this.loadPage(language, this.currentEncryptedPageId);
    });
}

loadPage(language: string, encryptedPageId: string): void {

  this.loading = true;
  this.pageData = null;
  this.errorMessage = '';

  this.pageService.getPage(language, encryptedPageId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({

      next: (res: any) => {

        if (res?.success && res?.data) {

          this.pageData = {
            ...res.data,
            description: res.data.description?.replace(
              /\{split_para\}/g,
              '<br><br>'
            )
          };

        } else {
          this.errorMessage = res?.message || 'Page not found.';
        }

        this.loading = false;
        this.cdr.markForCheck();

      },

      error: (err: any) => {

        console.error('Laravel API error:', err);

        this.errorMessage =
          err?.error?.message || 'Unable to load the page.';

        this.loading = false;
        this.cdr.markForCheck();

      }

    });
}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
