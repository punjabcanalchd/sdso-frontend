import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { LanguageService } from '../../../core/services/language.service';

interface AboutUs {
  page_id: number;
  public_id: string;
  encrypted_id?: string;
  slug: string;
  page_type: string;
  title: string;
  description: string;
  meta_title: string;
  meta_description: string;
  meta_keyword: string;
}

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent implements OnInit, OnDestroy {

  aboutUs: AboutUs | null = null;
  summaryText = '';
  isLoading = false;

  private readonly maxExcerptLength = 480;
  private api = inject(ApiService);
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);
  private langSub?: Subscription;

  ngOnInit(): void {
    this.langSub = this.languageService.currentLang$.subscribe(() => {
      this.loadAboutUs();
    });
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  get readMoreRoute(): string {
    const lang = this.languageService.getCurrentLang() || 'en';
    const encodedPageId = this.aboutUs?.encrypted_id || this.aboutUs?.public_id || this.aboutUs?.page_id;
    if (encodedPageId) {
      return `/pages/${lang}/${encodedPageId}`;
    }

    return lang === 'en' ? '/about' : `/${lang}/about`;
  }

  loadAboutUs(): void {
    const currentLanguage = this.languageService.getCurrentLang() || 'en';
    this.isLoading = true;

    this.api.get<any>(`/front/home/${currentLanguage}`).subscribe({
      next: (response: any) => {
        this.aboutUs = response?.data?.aboutUs ?? null;
        this.summaryText = this.buildExcerpt(this.aboutUs?.description);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: any) => {
        console.error('ABOUT US API ERROR:', error);
        this.aboutUs = null;
        this.summaryText = '';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private buildExcerpt(rawHtml: string | null | undefined): string {
    if (!rawHtml) {
      return '';
    }

    const sanitized = rawHtml.replace(/\{split_para\}/g, ' ');
    const container = document.createElement('div');
    container.innerHTML = sanitized;
    const plainText = (container.textContent || container.innerText || '')
      .replace(/\s+/g, ' ')
      .trim();

    if (plainText.length <= this.maxExcerptLength) {
      return plainText;
    }

    const cutIndex = plainText.lastIndexOf(' ', this.maxExcerptLength);
    const sliceEnd = cutIndex > this.maxExcerptLength * 0.6 ? cutIndex : this.maxExcerptLength;
    return `${plainText.slice(0, sliceEnd).trimEnd()}...`;
  }
}
