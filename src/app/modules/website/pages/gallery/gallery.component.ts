
import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  inject,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  BreadcrumbComponent,
  BreadcrumbItem
} from '../../../../shared/components/breadcrumb/breadcrumb';

import {
  GalleryService,
  GalleryAlbum,
  GalleryCategoryTab,
  GalleryPhoto
} from '../../../../core/services/gallery.service';

import { LanguageService } from '../../../../core/services/language.service';

@Component({
  selector: 'app-gallery-page',
  standalone: true,
  imports: [CommonModule, BreadcrumbComponent],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.scss'],
})
export class GalleryPageComponent implements OnInit, OnDestroy {

  private galleryService = inject(GalleryService);
  private languageService = inject(LanguageService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  isLoading = true;

  categories: GalleryCategoryTab[] = [];
  albums: GalleryAlbum[] = [];

  selectedCategoryId: number | string = 'all';

  // Lightbox
  selectedAlbum: GalleryAlbum | null = null;
  activePhotoIndex = 0;

  // Zoom
  zoomLevel = 1;
  readonly minZoom = 1;
  readonly maxZoom = 3;
  readonly zoomStep = 0.25;

  // Image dragging
  translateX = 0;
  translateY = 0;
  isDragging = false;

  private dragStartX = 0;
  private dragStartY = 0;
  private initialTranslateX = 0;
  private initialTranslateY = 0;

  // Slideshow
  isAutoplay = false;
  private autoplayInterval: ReturnType<typeof setInterval> | null = null;
  private readonly autoplayDelay = 4000;

  private routeSub?: Subscription;
  private langSub?: Subscription;

  readonly fallbackImage = '/assets/images/placeholder.png';

  get isPb(): boolean {
    return this.languageService.getCurrentLang() === 'pb';
  }

  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: this.isPb ? 'ਮੁੱਖ ਪੰਨਾ' : 'Home', route: '/' },
      { label: this.isPb ? 'ਫੋਟੋ ਗੈਲਰੀ' : 'Photo Gallery' },
    ];
  }

  get filteredAlbums(): GalleryAlbum[] {
    // Keep the existing album list until the category field in GalleryAlbum
    // is confirmed. This avoids filtering against an assumed property name.
    return this.albums;
  }

  get activePhoto(): GalleryPhoto {
    if (!this.selectedAlbum || !this.selectedAlbum.images?.length) {
      return {
        id: 0,
        url: this.fallbackImage,
        alt: 'Photo'
      };
    }

    return this.selectedAlbum.images[this.activePhotoIndex]
      || this.selectedAlbum.images[0];
  }

  get imageTransform(): string {
    return `translate(${this.translateX}px, ${this.translateY}px) scale(${this.zoomLevel})`;
  }

  ngOnInit(): void {

    this.routeSub = this.route.paramMap.subscribe(params => {

      const langParam =
        params.get('lang') ||
        this.route.parent?.snapshot.paramMap.get('lang');

      if (
        langParam &&
        this.languageService.isValidLanguage(langParam) &&
        this.languageService.getCurrentLang() !== langParam
      ) {
        this.languageService.setLanguage(langParam);
      }

      const idParam = params.get('id');

      if (idParam) {
        this.selectedCategoryId = isNaN(Number(idParam))
          ? idParam
          : Number(idParam);
      }

      this.loadGallery();
    });

    this.langSub = this.languageService.currentLang$.subscribe(() => {
      this.loadGallery();
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.langSub?.unsubscribe();

    this.stopAutoplay();
    this.restoreBodyScroll();
  }

  loadGallery(): void {
    this.isLoading = true;

    this.galleryService.getGalleryData('all').subscribe({
      next: (res) => {
        this.isLoading = false;

        if (res?.success && res.data) {
          this.categories = res.data.categories || [];
          this.albums = res.data.albums || [];
        } else {
          this.categories = [];
          this.albums = [];
        }

        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Failed to load gallery data:', err);
        this.cdr.markForCheck();
      }
    });
  }

  selectCategory(catId: number | string): void {
    this.selectedCategoryId = catId;
    this.cdr.markForCheck();
  }

  openLightbox(album: GalleryAlbum, photoIndex: number = 0): void {

    if (!album.images || album.images.length === 0) {
      album.images = [{
        id: 0,
        url: album.coverUrl || this.fallbackImage,
        alt: album.title,
        title: album.title,
        caption: album.description,
      }];
    }

    this.stopAutoplay();
    this.resetZoom();

    this.selectedAlbum = album;
    this.activePhotoIndex = photoIndex;

    this.lockBodyScroll();
    this.cdr.markForCheck();
  }

  closeLightbox(): void {
    this.stopAutoplay();

    this.selectedAlbum = null;
    this.activePhotoIndex = 0;

    this.resetZoom();
    this.endDrag();
    this.restoreBodyScroll();

    this.cdr.markForCheck();
  }

  nextPhoto(event?: Event): void {
    event?.stopPropagation();

    if (!this.selectedAlbum?.images?.length) {
      return;
    }

    this.activePhotoIndex =
      (this.activePhotoIndex + 1) % this.selectedAlbum.images.length;

    this.resetZoom();
    this.cdr.markForCheck();
  }

  prevPhoto(event?: Event): void {
    event?.stopPropagation();

    if (!this.selectedAlbum?.images?.length) {
      return;
    }

    this.activePhotoIndex =
      (this.activePhotoIndex - 1 + this.selectedAlbum.images.length)
      % this.selectedAlbum.images.length;

    this.resetZoom();
    this.cdr.markForCheck();
  }

  // -------------------------
  // Zoom controls
  // -------------------------

  zoomIn(): void {
    this.zoomLevel = Math.min(
      this.maxZoom,
      Number((this.zoomLevel + this.zoomStep).toFixed(2))
    );

    if (this.zoomLevel === 1) {
      this.resetPosition();
    }

    this.cdr.markForCheck();
  }

  zoomOut(): void {
    this.zoomLevel = Math.max(
      this.minZoom,
      Number((this.zoomLevel - this.zoomStep).toFixed(2))
    );

    if (this.zoomLevel === 1) {
      this.resetPosition();
    }

    this.cdr.markForCheck();
  }

  resetZoom(): void {
    this.zoomLevel = 1;
    this.resetPosition();
    this.cdr.markForCheck();
  }

  private resetPosition(): void {
    this.translateX = 0;
    this.translateY = 0;
    this.isDragging = false;
  }

  onViewerWheel(event: WheelEvent): void {
    if (!this.selectedAlbum) {
      return;
    }

    event.preventDefault();

    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  // -------------------------
  // Drag image when zoomed
  // -------------------------

  startDrag(event: PointerEvent): void {
    if (this.zoomLevel <= 1) {
      return;
    }

    event.preventDefault();

    this.isDragging = true;

    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;

    this.initialTranslateX = this.translateX;
    this.initialTranslateY = this.translateY;
  }

  onDragMove(event: PointerEvent): void {
    if (!this.isDragging) {
      return;
    }

    this.translateX =
      this.initialTranslateX + (event.clientX - this.dragStartX);

    this.translateY =
      this.initialTranslateY + (event.clientY - this.dragStartY);

    this.cdr.markForCheck();
  }

  endDrag(): void {
    this.isDragging = false;
  }

  // -------------------------
  // Slideshow
  // -------------------------

  toggleAutoplay(): void {
    if (this.isAutoplay) {
      this.stopAutoplay();
    } else {
      this.startAutoplay();
    }

    this.cdr.markForCheck();
  }

  private startAutoplay(): void {
    if (!this.selectedAlbum || this.selectedAlbum.images.length <= 1) {
      return;
    }

    this.stopAutoplay();
    this.isAutoplay = true;

    this.autoplayInterval = setInterval(() => {
      if (!this.selectedAlbum) {
        this.stopAutoplay();
        return;
      }

      this.nextPhoto();
    }, this.autoplayDelay);
  }

  private stopAutoplay(): void {
    if (this.autoplayInterval) {
      clearInterval(this.autoplayInterval);
      this.autoplayInterval = null;
    }

    this.isAutoplay = false;
  }

  // -------------------------
  // Image fallback
  // -------------------------

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;

    if (target && !target.src.endsWith(this.fallbackImage)) {
      target.onerror = null;
      target.src = this.fallbackImage;
    }
  }

  stripHtml(value?: string | null): string {
    if (!value) {
      return '';
    }

    return value
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim();
  }

  // -------------------------
  // Keyboard navigation
  // -------------------------

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {

    if (!this.selectedAlbum) {
      return;
    }

    switch (event.key) {

      case 'ArrowRight':
        event.preventDefault();
        this.nextPhoto();
        break;

      case 'ArrowLeft':
        event.preventDefault();
        this.prevPhoto();
        break;

      case 'Escape':
        event.preventDefault();
        this.closeLightbox();
        break;

      case '+':
      case '=':
        event.preventDefault();
        this.zoomIn();
        break;

      case '-':
        event.preventDefault();
        this.zoomOut();
        break;

      case '0':
        event.preventDefault();
        this.resetZoom();
        break;

      case ' ':
        event.preventDefault();
        this.toggleAutoplay();
        break;
    }
  }

  private lockBodyScroll(): void {
    document.body.classList.add('overflow-hidden');
  }

  private restoreBodyScroll(): void {
    document.body.classList.remove('overflow-hidden');
  }
}
