import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { LanguageService } from '../../../core/services/language.service';
import { NoticeBoardComponent } from '../../../modules/website/components/notice-board/notice-board-component';

export interface ImportantLink {
  template_id: number;
  public_id: string;
  encrypted_id?: string;
  name: string;
  url: string | null;
  route: string | null;
  external: boolean;
  status: boolean;
  display_on_home_page: boolean;
  access_type: number;
}

@Component({
  selector: 'app-announcements',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, NoticeBoardComponent],
  templateUrl: './announcements.component.html',
  styleUrl: './announcements.component.scss',
})
export class Announcements implements OnInit, OnDestroy {

  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private languageService = inject(LanguageService);

  importantLinks: ImportantLink[] = [];
  isLoading = false;
  private langSub?: Subscription;

  ngOnInit(): void {
    this.langSub = this.languageService.currentLang$.subscribe(() => {
      this.getHomeData();
    });
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  getHomeData(): void {
    this.isLoading = true;
    const language = this.languageService.getCurrentLang() || 'en';
    const isPb = language === 'pb';

    this.api.get<any>(`/front/home/${language}`).subscribe({
      next: (res) => {
        this.isLoading = false;

        if (res?.success && Array.isArray(res?.data?.importantLinks)) {
          this.importantLinks = res.data.importantLinks
            .map((item: any) => this.mapImportantLink(item, isPb))
            .filter((item: ImportantLink) => item.access_type === 1 && !!item.name);
        } else {
          this.importantLinks = [];
        }

        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load Important Links:', err);
        this.cdr.markForCheck();
      }
    });
  }

  getLocalizedRoute(route: string | null | undefined, includeEnglishPrefix: boolean = false): string {
    if (!route) {
      return '/';
    }

    const lang = this.languageService.getCurrentLang() || 'en';
    const cleanRoute = route.replace(/^\/+/, '');

    if (lang === 'en' && !includeEnglishPrefix) {
      return '/' + cleanRoute;
    }

    if (cleanRoute === lang || cleanRoute.startsWith(lang + '/')) {
      return '/' + cleanRoute;
    }

    return '/' + lang + '/' + cleanRoute;
  }

  private mapImportantLink(item: any, isPb: boolean): ImportantLink {
    const rawDesc = item.language_description?.message || item.languageDescription?.message;
    const parsedDesc = this.parsePayload(rawDesc);

    const nameEn = item.name_en || parsedDesc.name || item.name || '';
    const namePb = item.name_pb || (isPb ? parsedDesc.name : '') || '';
    const displayName = isPb ? (namePb || nameEn) : (nameEn || namePb);

    const extUrl = (item.external_url || parsedDesc.external_url || '').trim();
    const isExternal = Boolean(
      item.external ||
      (extUrl && (/^https?:\/\//i.test(extUrl) || extUrl.toLowerCase().endsWith('.pdf')))
    );

    let url: string | null = null;
    let route: string | null = null;

    if (isExternal && extUrl) {
      url = /^https?:\/\//i.test(extUrl) ? extUrl : '/' + extUrl.replace(/^\/+/, '');
    } else {
      const lang = this.languageService.getCurrentLang() || 'en';
      const encodedId = item.encrypted_id || item.public_id || item.template_id;
      const apiUrl = (item.url || '').trim();

      if (/^\/?(noticeboard|media|pages)\/(en|pb)\//i.test(apiUrl)) {
        route = apiUrl.startsWith('/') ? apiUrl : '/' + apiUrl;
      } else if (encodedId && (!extUrl || /^\/?noticeboard(\/\d+)?\/?$/i.test(extUrl))) {
        route = `/noticeboard/${lang}/${encodedId}`;
      } else if (extUrl || apiUrl) {
        route = this.getLocalizedRoute(extUrl || apiUrl);
      }
      url = route;
    }

    const rawAccess = item.access_type ?? parsedDesc.access_type ?? 1;
    const accessType = (rawAccess === 1 || rawAccess === '1' || rawAccess === 'public') ? 1 : 2;

    return {
      template_id: item.template_id,
      public_id: item.public_id || '',
      encrypted_id: item.encrypted_id || '',
      name: displayName,
      url,
      route,
      external: isExternal,
      status: Boolean(item.status),
      display_on_home_page: Boolean(item.display_on_home_page),
      access_type: accessType,
    };
  }

  private parsePayload(message: string | undefined | null): { name?: string; external_url?: string; access_type?: string | number } {
    if (!message || typeof message !== 'string') {
      return {};
    }

    const trimmed = message.trim();
    if (trimmed.startsWith('{')) {
      try {
        const data = JSON.parse(trimmed);
        return {
          name: data?.n || data?.name || '',
          external_url: data?.u || data?.external_url || '',
          access_type: data?.a ?? data?.access_type,
        };
      } catch {
        return { name: trimmed };
      }
    }

    return { name: trimmed };
  }
}
