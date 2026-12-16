import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { BehaviorSubject, map } from 'rxjs';
import { ApiService } from './api.service';
import { LanguageService } from './language.service';
import { environment } from '../../../environments/environment';

export interface SiteMinisterInfo {
  logo?: string | null;
  heading?: string;
  sub_heading?: string;
}

export interface SiteSettings {
  logo?: string | null;
  logo_raw?: string | null;
  secondary_logo?: string | null;
  logo_heading?: string;
  logo_heading_en?: string;
  logo_heading_pb?: string;
  logo_sub_heading?: string;
  logo_sub_heading_en?: string;
  logo_sub_heading_pb?: string;
  website_name?: string;
  headline?: string;
  site_icon?: string | null;
  default_banner?: string | null;
  ln_bg_color?: string | null;
  ln_txt_color?: string | null;
  site_theme_color?: string | null;
  site_theme_text_color?: string | null;
  file_size_status?: boolean;
  officials_enabled?: boolean;
  chief_minister?: SiteMinisterInfo;
  cabinet_minister?: SiteMinisterInfo;
  raw?: Record<string, any>;
}

@Injectable({
  providedIn: 'root'
})
export class SiteSettingsService {
  private api = inject(ApiService);
  private languageService = inject(LanguageService);
  private titleService = inject(Title);

  private settingsSubject = new BehaviorSubject<SiteSettings | null>(null);
  public settings$ = this.settingsSubject.asObservable();

  public logoUrl$ = this.settings$.pipe(map(s => s?.logo || null));
  public headline$ = this.settings$.pipe(map(s => s?.headline || null));
  public logoHeading$ = this.settings$.pipe(map(s => s?.logo_heading || null));
  public logoSubHeading$ = this.settings$.pipe(map(s => s?.logo_sub_heading || null));
  public siteIcon$ = this.settings$.pipe(map(s => s?.site_icon || null));
  public websiteName$ = this.settings$.pipe(map(s => s?.website_name || null));

  constructor() {
    this.languageService.currentLang$.subscribe(lang => {
      this.loadSettings(lang);
    });
  }

  loadSettings(lang?: string): void {
    const currentLang = lang || this.languageService.getCurrentLang() || 'en';
    this.api.get<any>(`/front/home/${currentLang}`).subscribe({
      next: (res) => {
        if (res?.success && res.data?.settings) {
          const settings = res.data.settings;
          this.settingsSubject.next(settings);
          this.applyThemeColors(settings.site_theme_color, settings.site_theme_text_color);
          this.updateFavicon(settings.site_icon);
          if (settings.website_name) {
            this.updateTitle(settings.website_name);
          }
        }
      },
      error: (err) => {
        console.error('Failed to load site settings:', err);
      }
    });
  }

  private updateFavicon(iconUrl?: string | null): void {
    const finalUrl = iconUrl ? this.resolveIconUrl(iconUrl) : '/assets/images/front/logo.png';
    let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = finalUrl.endsWith('.ico') ? 'image/x-icon' : 'image/png';
    link.href = finalUrl;
  }

  private resolveIconUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
      return url;
    }
    const clean = url.replace(/^\/+/, '');
    if (clean.startsWith('uploads/')) {
      return `${environment.baseUrl}/${clean}`;
    }
    const uploadUrl = environment.uploadUrl || `${environment.baseUrl}/uploads`;
    return `${uploadUrl}/${clean}`;
  }

  private updateTitle(name?: string | null): void {
    if (!name) return;
    this.titleService.setTitle(name);
  }

  get currentSettings(): SiteSettings | null {
    return this.settingsSubject.value;
  }

  updateThemeColor(themeColor: string, textColor: string = '#ffffff'): void {
    const previous = this.settingsSubject.value;
    const prevColor = previous?.site_theme_color ?? null;
    const prevText = previous?.site_theme_text_color ?? null;

    this.applyThemeColors(themeColor, textColor);
    if (previous) {
      this.settingsSubject.next({
        ...previous,
        site_theme_color: themeColor,
        site_theme_text_color: textColor,
      });
    }

    this.api.post<any>('/front/theme', {
      theme_color: themeColor,
      theme_text_color: textColor,
    }).subscribe({
      next: (res) => {
        const savedColor = res?.data?.site_theme_color || themeColor;
        const savedText = res?.data?.site_theme_text_color || textColor;
        this.applyThemeColors(savedColor, savedText);

        const latest = this.settingsSubject.value;
        if (latest) {
          this.settingsSubject.next({
            ...latest,
            site_theme_color: savedColor,
            site_theme_text_color: savedText,
          });
        }
      },
      error: (err) => {
        console.error('Failed to update theme color:', err);
        this.applyThemeColors(prevColor, prevText);
        if (previous) {
          this.settingsSubject.next(previous);
        }
      }
    });
  }

  private applyThemeColors(bgColor?: string | null, textColor?: string | null): void {
    const rootStyle = document.documentElement.style;
    const bgRgb = this.parseHexColor(bgColor);

    if (bgRgb) {
      const normalizedBg = this.rgbToHex(bgRgb.r, bgRgb.g, bgRgb.b);
      const darkBg = this.shadeRgb(bgRgb, -35);
      const lightBg = this.shadeRgb(bgRgb, 35);
      const softTintBg = this.mixWithWhite(bgRgb, 0.78);

      rootStyle.setProperty('--color-primary', normalizedBg);
      rootStyle.setProperty('--color-primary-dark', darkBg);
      rootStyle.setProperty('--color-primary-light', lightBg);
      rootStyle.setProperty('--color-light-blue', softTintBg);
      rootStyle.setProperty('--bs-primary', normalizedBg);
      rootStyle.setProperty('--bs-primary-rgb', `${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}`);
    } else {
      rootStyle.removeProperty('--color-primary');
      rootStyle.removeProperty('--color-primary-dark');
      rootStyle.removeProperty('--color-primary-light');
      rootStyle.removeProperty('--color-light-blue');
      rootStyle.removeProperty('--bs-primary');
      rootStyle.removeProperty('--bs-primary-rgb');
    }

    const txtRgb = this.parseHexColor(textColor);
    if (txtRgb) {
      rootStyle.setProperty('--color-primary-text', this.rgbToHex(txtRgb.r, txtRgb.g, txtRgb.b));
    } else {
      rootStyle.removeProperty('--color-primary-text');
    }
  }

  private parseHexColor(color?: string | null): { r: number; g: number; b: number } | null {
    if (!color || typeof color !== 'string') {
      return null;
    }

    const match = color.trim().match(/^#([a-fA-F0-9]{3}|[a-fA-F0-9]{6})$/);
    if (!match) {
      return null;
    }

    let hex = match[1];
    if (hex.length === 3) {
      hex = hex.split('').map(c => c + c).join('');
    }

    const intVal = parseInt(hex, 16);
    return {
      r: (intVal >> 16) & 255,
      g: (intVal >> 8) & 255,
      b: intVal & 255,
    };
  }

  private shadeRgb(rgb: { r: number; g: number; b: number }, delta: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, v));
    return this.rgbToHex(clamp(rgb.r + delta), clamp(rgb.g + delta), clamp(rgb.b + delta));
  }

  private mixWithWhite(rgb: { r: number; g: number; b: number }, whiteWeight: number): string {
    const mix = (channel: number) => Math.round(channel * (1 - whiteWeight) + 255 * whiteWeight);
    return this.rgbToHex(mix(rgb.r), mix(rgb.g), mix(rgb.b));
  }

  private rgbToHex(r: number, g: number, b: number): string {
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
}
