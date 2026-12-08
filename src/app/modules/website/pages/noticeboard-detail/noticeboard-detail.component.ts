import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { FrontendPagesService } from './../../pages/frontend-pages/frontend-pages.service';
import { LanguageService } from '../../../../core/services/language.service';
import { SharedModule } from '../../../../shared/shared-module';

@Component({
  selector: 'app-noticeboard-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, SharedModule],
  templateUrl: './noticeboard-detail.component.html',
  styleUrl: './noticeboard-detail.component.scss'
})
export class NoticeboardDetailComponent implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private pageService = inject(FrontendPagesService);
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);

  categoryData: any = null;
  notificationArray: { [key: number]: any[] } = {};
  noticeboardData: any = null;
  cid: number = 0;
  currentId: string = '';
  moduleMetaTitle = '';
  loading = false;
  errorMessage = '';

  private routeSub?: Subscription;
  private langSub?: Subscription;

  ngOnInit(): void {

  this.routeSub = this.route.paramMap.subscribe(params => {

    const id = (params.get('id') || '').trim();

    // Read the actual route parameter name
    const langParam = params.get('language') || params.get('lang');

    console.log('Route Language:', langParam);
    console.log('Encrypted ID:', id);

    if (!id || !langParam) {
      this.loading = false;
      this.errorMessage = 'Invalid noticeboard URL.';
      this.cdr.detectChanges();
      return;
    }

    this.currentId = id;

    const language = this.languageService.getLanguageCode(langParam);

    if (this.languageService.getCurrentLang() !== language) {
      this.languageService.setLanguage(language);
    }

    this.loadNoticeboard(language, id);
  });

  this.langSub = this.languageService.currentLang$.subscribe(lang => {

    if (!this.currentId) return;

    const language = this.languageService.getLanguageCode(lang);

    // Reload only when the language actually changes
    this.loadNoticeboard(language, this.currentId);

  });
}

// ngOnInit(): void {

//   this.routeSub = this.route.paramMap.subscribe(params => {

//     const id = (params.get('id') || '').trim();
//     const langParam = params.get('lang');

//     if (!id) {
//       this.loading = false;
//       this.errorMessage = 'Invalid noticeboard ID.';
//       this.cdr.markForCheck();
//       return;
//     }

//     this.currentId = id;

//     const language = this.languageService.getLanguageCode(langParam);

//     if (
//       langParam &&
//       this.languageService.isValidLanguage(langParam) &&
//       this.languageService.getCurrentLang() !== language
//     ) {
//       this.languageService.setLanguage(language);
//     }

//     this.loadNoticeboard(language, id);
//   });

//   this.langSub = this.languageService.currentLang$.subscribe(lang => {

//     if (!this.currentId) return;

//     const language = this.languageService.getLanguageCode(lang);

//     this.loadNoticeboard(language, this.currentId);

//   });
// }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.langSub?.unsubscribe();
  }

  // private resolveLanguageId(langParam?: string | null): number {
  //   if (langParam === '2' || langParam === 'pb') {
  //     return 2;
  //   }
  //   if (langParam === '1' || langParam === 'en') {
  //     return 1;
  //   }
  //   return this.languageService.getCurrentLanguageId();
  // }

getDetailRoute(id: string | number): string {
  const lang = this.languageService.getLanguageCode();
  return lang === 'en'
    ? `/noticeboard/${id}`
    : `/${lang}/noticeboard/${id}`;
}

loadNoticeboard(language: string, id: string): void {
    this.loading = true;
    this.errorMessage = '';

    this.pageService.getNoticeboard(language, id).subscribe({

      next: (response: any) => {

        if (response?.status && response?.data) {
          // const data = response.data;
          // this.categoryData = data.category_data || null;
          // this.notificationArray = data.notificationarray || {};
          // console.log("data==",data);

          // if (this.notificationArray) {
          //   for (const keyStr of Object.keys(this.notificationArray)) {
          //     const catKey = Number(keyStr);
          //     this.notificationArray[catKey] = (this.notificationArray[catKey] || []).map((item: any) => {
          //       let title = item.title || '';
          //       let description = item.description || '';
          //       const msg = item.message || '';

          //       if (typeof msg === 'string' && msg.trim().startsWith('{')) {
          //         try {
          //           const parsed = JSON.parse(msg);
          //           if (parsed && typeof parsed === 'object') {
          //             title = parsed.title || title;
          //             description = parsed.description || description;
          //           }
          //         } catch { }
          //       }

          //       if (typeof title === 'string' && title.trim().startsWith('{')) {
          //         try {
          //           const parsed = JSON.parse(title);
          //           if (parsed && typeof parsed === 'object') {
          //             title = parsed.title || '';
          //             description = description || parsed.description || '';
          //           }
          //         } catch { }
          //       }

          //       return {
          //         ...item,
          //         title: title || item.name || '',
          //         description: description || (!title ? msg : ''),
          //         message: description || title || msg,
          //       };
          //     });
          //   }
          // }

          // this.noticeboardData = data.noticeboard_data || null;
          // this.cid = Number(data.cid) || 0;
          // this.moduleMetaTitle = data.module_meta_title || '';


          const data = response.data;
        console.log('Category:', data.category_data);
        console.log('Noticeboard Data:', data.noticeboard_data);
        console.log('Actual Notices:', data.noticeboard_data?.data);
        console.log('Notification Array:', data.notificationarray);

        this.categoryData = data.category_data || null;
        this.notificationArray = data.notificationarray || {};
        this.noticeboardData = data.noticeboard_data || null;

        this.cid = Number(data.cid) || 0;
        this.moduleMetaTitle = data.module_meta_title || '';
        } else {
          this.errorMessage = response?.message || 'Noticeboard not found.';
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Noticeboard API Error:', error);
        this.errorMessage = 'Unable to load noticeboard details.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  getCategoryName(): string {
    const languageId = this.languageService.getCurrentLanguageId();
    const description = this.categoryData?.descriptions?.find(
      (item: any) => Number(item.language_id) === Number(languageId)
    );
    const rawMsg = description?.message;

    if (typeof rawMsg === 'string' && rawMsg.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawMsg);
        if (parsed?.n || parsed?.name) {
          return parsed.n || parsed.name;
        }
      } catch { }
    }

    return rawMsg || this.categoryData?.name || '';
  }
}
