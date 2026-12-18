import { ChangeDetectorRef, Component, Input, OnInit, ViewChild, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentListComponent, TableColumn } from '../../../../shared/components/document-list/document-list.component';
import { ModalFormComponent } from '../../../../shared/components/modal-form/modal-form.component';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { videoSectionSchema } from './video-section-form.schema';

@Component({
  standalone: true,
  selector: 'app-video-section',
  imports: [
    DocumentListComponent,
    ModalFormComponent
  ],
  templateUrl: './video-section.component.html',
  styleUrl: './video-section.component.scss'
})
export class VideoSectionComponent implements OnInit {
  @ViewChild(ModalFormComponent)
  videoModal!: ModalFormComponent;

  @Input() isAdmin = true;

  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  data: any[] = [];
  formInitialData: any = {};
  editingVideoId: string | null = null;
  editingVideoType: 'youtube' | 'local' = 'youtube';
  isLoading = false;
  videoSchema = videoSectionSchema;

  currentPage = 1;
  pageSize = 25;
  pagination: any = {};
  search = '';
  sortColumn = '';
  sortDirection = 'desc';

  tableColumns: TableColumn[] = [
    {
      key: 'name',
      label: 'Name',
      widthClass: 'col-2',
      sortable: true,
      type: 'text'
    },
    {
      key: 'videoTypeLabel',
      label: 'Video Type',
      widthClass: 'col-1',
      sortable: false,
      type: 'text'
    },
    {
      key: 'descriptionHtml',
      label: 'Description',
      widthClass: 'col-3',
      sortable: false,
      type: 'html'
    },
    {
      key: 'linkHtml',
      label: 'Video',
      widthClass: 'col-2',
      sortable: false,
      type: 'html'
    },
    {
      key: 'image',
      label: 'Thumbnail',
      widthClass: 'col-2',
      type: 'image'
    },
    {
      key: 'status',
      label: 'Status',
      widthClass: 'col-1',
      type: 'toggle',
      toggleConfig: {
        trueLabel: 'Active',
        falseLabel: 'Inactive'
      }
    },
    {
      key: 'action',
      label: 'Action',
      widthClass: 'col-1',
      type: 'edit'
    }
  ];

  ngOnInit(): void {
    this.loadVideos();
  }

  loadVideos(page: number = this.currentPage): void {
    this.currentPage = page;
    this.isLoading = true;

    const params = {
      page: this.currentPage,
      per_page: this.pageSize,
      search: this.search,
      sort_column: this.sortColumn,
      sort_direction: this.sortDirection
    };

    this.authService.getYtSections(params).subscribe({
      next: (res: any) => {
        const rows = res?.data || [];
        this.data = rows.map((video: any, index: number) => {
          const videoType = video.video_type === 'local' ? 'local' : 'youtube';
          const safeName = this.escapeHtml(video.name || 'N/A');
          const safeDescEn = this.escapeHtml(video.description_en || '');
          const safeDescPb = this.escapeHtml(video.description_pb || '');
          const rawUrl = videoType === 'local'
            ? (video.video_url || '')
            : this.normalizeExternalUrl(video.link || '');
          const safeDisplayLink = this.escapeHtml(
            videoType === 'local' ? (video.link || '').split('/').pop() || 'Local Video' : (video.link || '')
          );

          return {
            id: video.public_id || video.youtube_id,
            public_id: video.public_id,
            youtube_id: video.youtube_id,
            originalSeq: (params.page - 1) * params.per_page + index + 1,
            name: video.name || 'N/A',
            videoTypeLabel: videoType === 'local' ? 'Local' : 'Youtube',
            descriptionHtml: `
              <div class="small">
                ${safeDescEn ? `<div><span class="fw-semibold text-muted">EN:</span> ${safeDescEn}</div>` : ''}
                ${safeDescPb ? `<div><span class="fw-semibold text-muted">PB:</span> ${safeDescPb}</div>` : ''}
                ${!safeDescEn && !safeDescPb ? `<span class="text-muted">${safeName}</span>` : ''}
              </div>
            `,
            linkHtml: rawUrl
              ? `<a href="${this.escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" class="text-primary text-decoration-none d-inline-flex align-items-center gap-1 text-break">
                   <i class="bi ${videoType === 'local' ? 'bi-camera-video-fill text-primary' : 'bi-youtube text-danger'} fs-5"></i>
                   <span>${safeDisplayLink}</span>
                 </a>`
              : '<span class="text-muted">-</span>',
            image: video.image_url || '',
            status: !!video.status,
            canEdit: true,
            originalData: video
          };
        });

        this.pagination = res?.pagination || {};
        this.currentPage = res?.pagination?.current_page || 1;
        this.pageSize = res?.pagination?.per_page || this.pageSize;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Failed to load videos:', err);
        this.isLoading = false;
        this.toast.show('error', err.error?.message || 'Failed to load video section records');
        this.cdr.detectChanges();
      }
    });
  }

  handleAction(event: any): void {
    const action = event?.action;
    const row = event?.row;

    if (action === 'edit') {
      const publicId = row?.public_id || row?.id;
      if (!publicId) {
        this.toast.show('error', 'Video identifier is missing');
        return;
      }
      this.openEditModal(String(publicId));
      return;
    }

    if (action === 'toggle_status') {
      const publicId = row?.public_id || row?.id;
      if (!publicId) {
        this.toast.show('error', 'Video identifier is missing');
        return;
      }
      const nextStatus = Boolean(row?.status);
      this.updateVideoStatus(String(publicId), nextStatus);
    }
  }

  openEditModal(publicId: string): void {
    this.editingVideoId = publicId;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { public_id: publicId },
      queryParamsHandling: 'merge'
    }).then(() => {
      this.authService.getYtSectionById(publicId).subscribe({
        next: (res: any) => {
          const video = res?.data;
          if (!video) {
            this.toast.show('error', 'Video details not found');
            return;
          }

          const videoType: 'youtube' | 'local' = video.video_type === 'local' ? 'local' : 'youtube';
          this.editingVideoType = videoType;

          const patchValue = {
            name: video.name ?? '',
            video_type: videoType,
            link: videoType === 'youtube' ? (video.link ?? '') : '',
            video_file: videoType === 'local' ? (video.video_url ?? '') : null,
            image: video.image_url ?? '',
            status: !!video.status,
            description_en: video.description_en ?? '',
            description_pb: video.description_pb ?? '',
            same_as_english_pb: false
          };

          this.formInitialData = patchValue;
          this.videoModal.open();

          setTimeout(() => {
            const form = this.videoModal?.dynamicForm?.form;
            if (form) {
              form.patchValue(patchValue);
              this.cdr.detectChanges();
            }
          }, 250);
        },
        error: (err: any) => {
          console.error('Failed to load video details:', err);
          this.toast.show('error', err.error?.message || 'Failed to load video details');
        }
      });
    });
  }

  onSubmit(formValue: any): void {
    if (!this.editingVideoId) {
      this.toast.show('error', 'Video ID is missing');
      return;
    }

    const videoType: 'youtube' | 'local' = formValue?.video_type === 'local' ? 'local' : 'youtube';

    if (
      videoType === 'local'
      && !(formValue?.video_file instanceof File)
      && this.editingVideoType !== 'local'
    ) {
      this.toast.show('warning', 'Please select a video file to upload.');
      return;
    }

    const payload = new FormData();
    payload.append('name', (formValue?.name || '').trim());
    payload.append('video_type', videoType);
    payload.append('status', formValue?.status ? '1' : '0');
    payload.append('description_en', formValue?.description_en ?? '');
    payload.append('description_pb', formValue?.description_pb ?? '');

    if (videoType === 'youtube') {
      payload.append('link', (formValue?.link || '').trim());
    } else if (formValue?.video_file instanceof File) {
      payload.append('video_file', formValue.video_file);
    }

    if (formValue?.image instanceof File) {
      payload.append('image', formValue.image);
    }

    this.authService.updateYtSection(this.editingVideoId, payload).subscribe({
      next: (res: any) => {
        this.toast.show('success', res?.message || 'Video updated successfully');
        this.videoModal.close();
        this.loadVideos(this.currentPage);
      },
      error: (err: any) => {
        console.error('Failed to update video:', err);
        this.toast.show('error', err.error?.message || 'Failed to update video');
      }
    });
  }

  updateVideoStatus(publicId: string, status: boolean): void {
    this.authService.updateYtSectionStatus(publicId, status).subscribe({
      next: (res: any) => {
        this.toast.show('success', res?.message || 'Video status updated successfully');
        this.loadVideos(this.currentPage);
      },
      error: (err: any) => {
        console.error('Failed to update video status:', err);
        this.toast.show('error', err.error?.message || 'Failed to update video status');
        this.loadVideos(this.currentPage);
      }
    });
  }

  searchVideos(text: string): void {
    this.search = text;
    this.currentPage = 1;
    this.loadVideos(1);
  }

  sortVideos(event: any): void {
    this.sortColumn = event.column;
    this.sortDirection = event.direction;
    this.currentPage = 1;
    this.loadVideos(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadVideos(1);
  }

  onModalClosed(): void {
    this.editingVideoId = null;
    this.editingVideoType = 'youtube';
    this.formInitialData = {};

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { public_id: null },
      queryParamsHandling: 'merge'
    });
  }

  private normalizeExternalUrl(link: string): string {
    const trimmed = link.trim();
    if (!trimmed) {
      return '';
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }

  private escapeHtml(value: string): string {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
