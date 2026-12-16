import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { SiteSettingsService } from './core/services/site-settings.service';
import { ToastComponent } from './shared/components/toast/toast.component';
import { SpinnerComponent } from './shared/components/spinner/spinner.component';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent,SpinnerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class App {

  private titleService = inject(Title);
  private translate = inject(TranslateService);
  private siteSettings = inject(SiteSettingsService);

  constructor() {
    this.translate.stream('Header.HeadLine').subscribe((title: string) => {
      if (title && title !== 'Header.HeadLine') {
        this.titleService.setTitle(title);
      }
    });
  }

  
}