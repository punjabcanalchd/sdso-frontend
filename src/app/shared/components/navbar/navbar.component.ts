import { Component, HostListener, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { TranslateModule, TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { environment } from '../../../../environments/environment';
import { LanguageService } from '../../../core/services/language.service';



export interface NavItem {
  id?: number;
  parent_id?: number | null;
  label: string;
  route?: string;
  externalUrl?: string;
  children?: NavItem[];
  isOpen?: boolean;
  icon?: string;
  encrypted_id: string;
  linkType?: number;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslateModule, TranslatePipe],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent implements OnInit, OnDestroy {
  private rawMenus: any[] = [];
  private langSub?: Subscription;
  private router = inject(Router);
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  
  isAuthenticated$ = this.auth.isAuthenticated$();
  isLoading = false;

  constructor(
  public languageService: LanguageService
) {}
   private readonly baseUrl = environment.baseUrl;

  logout(): void {
    this.auth.logout();
    this.closeMenu();
  }
  navigateDashboard(): void {
    this.router.navigate([
      this.auth.getDashboardRoute()
    ]);
  }
  isMenuOpen = false;
  navItems: NavItem[] = [];
  ngOnInit() {
    this.fetchAndBuildNavbar();
    this.langSub = this.languageService.currentLang$.subscribe(() => {
      if (this.rawMenus.length > 0) {
        this.buildNavTree();
      }
    });
  }

  ngOnDestroy() {
    this.langSub?.unsubscribe();
  }

  private isItemActive(item: any): boolean {
    return !!item && (item.status === true || item.status == 1 || item.status === '1' || item.status === 'true');
  }

// private buildNavTree(): void {

//   const language = this.languageService.getLanguageCode();
//   const isPb = language === 'pb';

//   const mapMenu = (m: any): NavItem => {

//     let internalRoute: string | undefined = '/';
//     let extUrl: string | undefined;

//     console.log("LINK Type===",m.link_type);

//     // Internal page navigation using encrypted ID
//     if (m.link_type == 0 && m.encrypted_id) {
//       internalRoute = `/pages/${language}/${m.encrypted_id}`;
//     }
//      else if (m.link_type == 3 && m.encrypted_id) {

//       internalRoute = language === 'en'
//         ? `/noticeboard/en/${m.encrypted_id}`
//         : `/pb/noticeboard/pb/${m.encrypted_id}`;

//     }
//     else if (m.external_link) {

//       const link = m.external_link.trim();

//       if (
//         link.toLowerCase().endsWith('.pdf') ||
//         /^https?:\/\//i.test(link)
//       ) {
//         extUrl = link.startsWith('/') && !/^https?:\/\//i.test(link)
//           ? link
//           : link;

//         internalRoute = undefined;

//       } else {

//         internalRoute = link.startsWith('/')
//           ? link
//           : `/${link}`;

//       }
//     }

//     const label = isPb
//       ? (
//           m.punjabi_description?.message ||
//           m.name_pa ||
//           m.english_description?.message ||
//           m.name_en ||
//           'Unnamed Menu'
//         )
//       : (
//           m.english_description?.message ||
//           m.name_en ||
//           m.punjabi_description?.message ||
//           m.name_pa ||
//           'Unnamed Menu'
//         );

//     const mapped: NavItem = {
//       id: m.menu_id,
//       parent_id: m.parent_id,
//       encrypted_id: m.encrypted_id,
//       label,
//       route: internalRoute,
//       externalUrl: extUrl,
//       isOpen: false
//     };

//     if (m.children?.length) {
//       mapped.children = m.children
//         .filter((child: any) => this.isItemActive(child))
//         .map((child: any) => mapMenu(child));
//     }

//     return mapped;
//   };

//   const activeMenus = this.rawMenus
//     .filter((m: any) => this.isItemActive(m))
//     .sort(
//       (a: any, b: any) =>
//         (Number(a.sort_order) || 0) -
//         (Number(b.sort_order) || 0)
//     );

//   this.navItems = activeMenus.map((m: any) => mapMenu(m));

//   this.cdr.detectChanges();
// }



private buildNavTree(): void {

  const isPb = this.languageService.getLanguageCode() === 'pb';

  const mapMenu = (m: any): NavItem => {

    const url = this.getMenuUrl(m);
    
    console.log("url======",url);

    const label = isPb
      ? (
          m.punjabi_description?.message ||
          m.name_pa ||
          m.english_description?.message ||
          m.name_en ||
          'Unnamed Menu'
        )
      : (
          m.english_description?.message ||
          m.name_en ||
          m.punjabi_description?.message ||
          m.name_pa ||
          'Unnamed Menu'
        );

    const mapped: NavItem = {
      id: m.menu_id,
      parent_id: m.parent_id,
      encrypted_id: m.encrypted_id,
      label,
      linkType: Number(m.link_type),
      route: url.route,
      externalUrl: url.externalUrl,
      isOpen: false
    };

    if (m.children?.length) {
      mapped.children = m.children
        .filter((child: any) => this.isItemActive(child))
        .sort(
          (a: any, b: any) =>
            (Number(a.sort_order) || 0) -
            (Number(b.sort_order) || 0)
        )
        .map((child: any) => mapMenu(child));
    }

    return mapped;
  };

  const activeMenus = this.rawMenus
    .filter((m: any) => this.isItemActive(m))
    .sort(
      (a: any, b: any) =>
        (Number(a.sort_order) || 0) -
        (Number(b.sort_order) || 0)
    );

  this.navItems = activeMenus.map((m: any) => mapMenu(m));

  this.cdr.detectChanges();
}
  fetchAndBuildNavbar() {
    this.isLoading = true;  
      this.api.get<any>(`/front/home/${this.languageService.getCurrentLang()}`).subscribe({

      next: (res) => {
       this.rawMenus = res.data?.menus || [];
        this.buildNavTree();
         this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {          
        console.error('Home API error:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

    toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    if (!this.isMenuOpen) {
      this.closeAllSubmenus();
    }
  }

  closeMenu(): void {
    this.isMenuOpen = false;
    this.closeAllSubmenus();
  }


  toggleSubmenu(item: NavItem, siblingGroup?: NavItem[]): void {
    const targetState = !item.isOpen;

    if (siblingGroup) {
      siblingGroup.forEach(sibling => sibling.isOpen = false);
    } else {
      this.closeAllSubmenus();
    }

    item.isOpen = targetState;
  }

  private closeAllSubmenus(iteams: NavItem[] = this.navItems): void {
    iteams.forEach(item => {
      item.isOpen = false;
      if (item.children && item.children.length > 0) {
        this.closeAllSubmenus(item.children);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    if (!target.closest('.navbar')) {
      this.closeMenu();
    }
  }


getLocalizedRoute(route: string | undefined | null): string {

  if (!route) {
    return '/';
  }

  const lang = this.languageService.getLanguageCode();
  const cleanRoute = route.replace(/^\/+/, '');

  if (lang === 'en') {
    return `/${cleanRoute}`;
  }

  if (cleanRoute === lang || cleanRoute.startsWith(lang + '/')) {
    return `/${cleanRoute}`;
  }

  return `/${lang}/${cleanRoute}`;
}
 
private getMenuUrl(m: any): {
  route?: string;
  externalUrl?: string;
} {

  const language = this.languageService.getLanguageCode();

  // 1. Internal pages
  if (Number(m.link_type) === 0 && m.encrypted_id) {
    return {
      route: `/pages/${language}/${m.encrypted_id}`
    };
  }

  const link = m.external_link?.trim() || '';

  // 2. Noticeboard
  if (/^noticeboard\/\d+\/?$/i.test(link) && m.encrypted_id) {
    return {
      route: `/noticeboard/${language}/${m.encrypted_id}`
    };
  }

  // 3. Media
  if (/^media\/\d+\/?$/i.test(link) && m.encrypted_id) {
    return {
      route: `/media/${language}/${m.encrypted_id}`
    };
  }

  // 4. PDF or external website
  if (/\.pdf$/i.test(link) || /^https?:\/\//i.test(link)) {
    return {
      externalUrl: /^https?:\/\//i.test(link)
        ? link
        : `${this.baseUrl}/${link.replace(/^\/+/, '')}`
    };
  }

  // 5. Other custom Angular routes
  if (link) {
    return {
      route: link.startsWith('/') ? link : `/${link}`
    };
  }

  return { route: '/' };
}
  //   private getLanguagePrefix(): string {
  //     return window.location.pathname.startsWith('/pb') ? 'pb' : 'en';
  //   }

  // private getMenuUrl(route: string): string {
  //     const language = this.getLanguagePrefix();
  //     const cleanRoute = route.replace(/^\/+/, '');

  //     return `${this.baseUrl}/${language}/${cleanRoute}`;
  //   }
}