import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../../core/services/api.service';
import { LanguageService } from '../../../../core/services/language.service';

@Injectable({
  providedIn: 'root'
})
export class FrontendPagesService {
  private api = inject(ApiService);
  private languageService = inject(LanguageService);


getPage(language: string, pageId: string) {
  return this.api.get<any>(
    `/front/pages/${language}/${pageId}`
  );
}


getNoticeboard(language: string, id: string) {
  return this.api.get<any>(
    `/front/noticeboard/${language}/${id}`
  );
}


}
