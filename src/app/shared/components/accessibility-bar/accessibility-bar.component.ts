import { Component, HostListener, ChangeDetectorRef, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { LanguageService } from '../../../core/services/language.service';
import { SiteSettingsService } from '../../../core/services/site-settings.service';
import { SharedModule } from './../../shared-module';

export interface ThemePaletteOption {
  name: string;
  namePb: string;
  color: string;
  textColor: string;
}

@Component({
  selector: 'app-accessibility-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SharedModule],
  templateUrl: './accessibility-bar.component.html',
  styleUrl: './accessibility-bar.component.scss',
})
export class AccessibilityBarComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  
  public languageService = inject(LanguageService);
  private siteSettings = inject(SiteSettingsService);
  public headline$ = this.siteSettings.headline$;

  // ==========================================
  // Properties
  // ==========================================

  currentFontSize = 100;
  fontDropdownOpen = false;
  searchOpen = false;
  themeDropdownOpen = false;

  searchQuery = '';
  currentLangLabel = 'English';
  currentDateTime = new Date();
  activeThemeColor = '#155ec9';
  private intervalId: any;
  private settingsSub?: Subscription;
  private cdr = inject(ChangeDetectorRef);

  readonly themePalettes: ThemePaletteOption[] = [
    { name: 'Blue', namePb: 'ਨੀਲਾ', color: '#155ec9', textColor: '#ffffff' },
    { name: 'Orange', namePb: 'ਸੰਤਰੀ', color: '#ea5822', textColor: '#ffffff' },
    { name: 'Purple', namePb: 'ਜਾਮਨੀ', color: '#635bff', textColor: '#ffffff' },
    { name: 'Royal Blue', namePb: 'ਗੂੜ੍ਹਾ ਨੀਲਾ', color: '#0b3be0', textColor: '#ffffff' },
    { name: 'Green', namePb: 'ਹਰਾ', color: '#3b5723', textColor: '#ffffff' },
  ];

  fontOptions = [
    { label: 'Decrease (A-)', value: 90 },
    { label: 'Normal (A)', value: 100 },
    { label: 'Large (A+)', value: 115 },
    { label: 'Larger (A++)', value: 130 },
  ];

  // ==========================================
  // Getters
  // ==========================================

  get isSearchOpen(): boolean {
    return this.searchOpen;
  }

  ngOnInit(): void {
    this.intervalId = setInterval(() => {
      this.currentDateTime = new Date();
      this.cdr.markForCheck();
    }, 1000);

    this.settingsSub = this.siteSettings.settings$.subscribe((settings) => {
      if (settings?.site_theme_color) {
        this.activeThemeColor = settings.site_theme_color.toLowerCase();
        this.cdr.markForCheck();
      }
    });
  }

  // ==========================================
  // Clock
  // ==========================================

  currentTime(): string {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  // ==========================================
  // Skip to Main Content
  // ==========================================

  scrollToMainContent(event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    const target =
      document.getElementById('about-section') ??
      document.getElementById('main-content');

    if (target) {
      target.focus({ preventScroll: true });
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY,
        behavior: 'instant',
      });
    }
  }

  // ==========================================
  // Font Size
  // ==========================================

  setFontSize(value: number): void {
    this.currentFontSize = value;
    document.documentElement.style.fontSize = `${value}%`;
    this.fontDropdownOpen = false;
  }

  increaseFontSize(): void {
    if (this.currentFontSize < 130) {
      this.setFontSize(this.currentFontSize + 15);
    }
  }

  decreaseFontSize(): void {
    if (this.currentFontSize > 90) {
      this.setFontSize(this.currentFontSize - 15);
    }
  }

  getFontSizeLabel(): string {
    switch (this.currentFontSize) {
      case 90:
        return 'Small';
      case 100:
        return 'Normal';
      case 115:
        return 'Large';
      case 130:
        return 'Extra Large';
      default:
        return `${this.currentFontSize}%`;
    }
  }

  toggleFontDropdown(): void {
    this.fontDropdownOpen = !this.fontDropdownOpen;
    this.searchOpen = false;
    this.themeDropdownOpen = false;
  }

  // ==========================================
  // Theme Color Palette
  // ==========================================

  toggleThemeDropdown(): void {
    this.themeDropdownOpen = !this.themeDropdownOpen;
    this.searchOpen = false;
    this.fontDropdownOpen = false;
  }

  selectThemeColor(palette: ThemePaletteOption): void {
    this.activeThemeColor = palette.color.toLowerCase();
    this.themeDropdownOpen = false;
    this.siteSettings.updateThemeColor(palette.color, palette.textColor);
  }

  isThemeActive(color: string): boolean {
    return this.activeThemeColor.toLowerCase() === color.toLowerCase();
  }

  // ==========================================
  // Search
  // ==========================================

  toggleSearch(): void {
    this.searchOpen = !this.searchOpen;
    this.fontDropdownOpen = false;
    this.themeDropdownOpen = false;
  }

  onSearch(event: Event): void {
    event.preventDefault();
    this.executeSearch(this.searchQuery);
  }

  executeSearch(query: string): void {
    const trimmed = query?.trim();
    if (!trimmed) {
      return;
    }

    this.searchOpen = false;
    const lang = this.languageService.getCurrentLang();
    const targetRoute = lang === 'pb' ? ['/pb', 'search'] : ['/search'];

    this.router.navigate(targetRoute, {
      queryParams: { q: trimmed },
    });
  }

  // ==========================================
  // Language
  // ==========================================

  // toggleLanguage(): void {
  //   this.currentLangLabel =
  //     this.currentLangLabel === 'English'
  //       ? 'ਪੰਜਾਬੀ'
  //       : 'English';
  // }

  // ==========================================
  // High Contrast
  // ==========================================

  toggleHighContrast(): void {
    document.body.classList.toggle('high-contrast');
  }

  // ==========================================
  // Close dropdowns when clicking outside
  // ==========================================

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    if (!target.closest('.position-relative') && !target.closest('.mobile-theme-trigger')) {
      this.fontDropdownOpen = false;
      this.searchOpen = false;
      this.themeDropdownOpen = false;
    }
  }

  // ==========================================
  // Cleanup
  // ==========================================

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.settingsSub?.unsubscribe();
  }

  // Language
  readonly languages = this.languageService.getAvailableLanguages();

get currentLanguage() {
  return this.languageService.getCurrentLang();
}

get sitemapRoute(): string[] {
  const language = this.languageService.getCurrentLang();
  return language === 'en' ? ['/sitemap'] : ['/', language, 'sitemap'];
}

onLanguageChange(lang: string): void {

  if (!this.languageService.isValidLanguage(lang)) {
    return;
  }

  // Update selected language
  this.languageService.changeLanguage(lang);

  // Get current URL (preserve query parameters on language switch)
  const [currentUrl, queryString] = this.router.url.split('#')[0].split('?');

  const segments = currentUrl.split('/').filter(Boolean);

  // Remove existing language prefix
  if (
    segments.length > 0 &&
    this.languageService.isValidLanguage(segments[0])
  ) {
    segments.shift();
  }

  // Add language prefix
  if (lang !== 'en') {
    segments.unshift(lang);
  }

  const newUrl = '/' + segments.join('/') + (queryString ? `?${queryString}` : '');

  // Navigate without browser reload
  this.router.navigateByUrl(newUrl);
}

}