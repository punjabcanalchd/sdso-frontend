import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  OnChanges,
  SimpleChanges
} from '@angular/core';
import { ToastService } from '../../services/toast.service';

declare const tinymce: any;
 
@Component({
  selector: 'app-tinymce-editor',
  standalone: true,
  templateUrl: './tinymce-editor.component.html',
  styleUrls: ['./tinymce-editor.component.scss']
})
export class TinymceEditorComponent
  implements AfterViewInit, OnDestroy, OnChanges {
 
  private static focusinListenerAdded = false;
 
  constructor(
    private toast: ToastService
  ) {
    TinymceEditorComponent.initFocusinHandler();
  }
 
  /**
   * Fix for Bootstrap modal focus
   */
  private static initFocusinHandler(): void {
    if (TinymceEditorComponent.focusinListenerAdded || typeof document === 'undefined') {
      return;
    }
    document.addEventListener(
      'focusin',
      (e: Event) => {
        const target = e.target as Element | null;
        if (
          target?.closest?.(
            '.tox-tinymce-aux, .moxman-window, .tam-assetmanager-root, .tox'
          )
        ) {
          e.stopImmediatePropagation();
        }
      },
      true
    );
    TinymceEditorComponent.focusinListenerAdded = true;
  }
 
  @ViewChild('editor')
  editor!: ElementRef;
 
  @ViewChild('fileInput')
  fileInput!: ElementRef<HTMLInputElement>;
 
  @Input()
  value = '';
 
  @Output()
  valueChange = new EventEmitter<string>();
 
  currentEditor: any;
  isEditorReady = false;
 
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] && this.currentEditor && this.isEditorReady) {
      const newValue = changes['value'].currentValue || '';
      if (this.currentEditor.getContent() !== newValue) {
        this.currentEditor.setContent(newValue);
      }
    }
  }
 
async ngAfterViewInit(): Promise<void> {

  try {

    await this.loadTinymceScript();

    const tiny = (window as any).tinymce;

    if (!tiny) {
      throw new Error('TinyMCE is not available.');
    }

    this.initEditor();

  } catch (error) {

    console.error('TinyMCE initialization error:', error);

  }

}



private static tinymceLoading: Promise<void> | null = null;

private loadTinymceScript(): Promise<void> {

  const tiny = (window as any).tinymce;

  if (tiny) {
    return Promise.resolve();
  }

  if (!TinymceEditorComponent.tinymceLoading) {

    TinymceEditorComponent.tinymceLoading =
      new Promise<void>((resolve, reject) => {

        const script = document.createElement('script');

        script.src = '/lib/tinymce/js/tinymce/tinymce.min.js';

        script.onload = () => {

          if ((window as any).tinymce) {
            resolve();
          } else {
            TinymceEditorComponent.tinymceLoading = null;
            reject(new Error('TinyMCE loaded but not initialized.'));
          }

        };

        script.onerror = () => {
          TinymceEditorComponent.tinymceLoading = null;
          reject(new Error('Unable to load TinyMCE script.'));
        };

        document.head.appendChild(script);

      });
  }

  return TinymceEditorComponent.tinymceLoading;
}

  private initEditor(): void {
    tinymce.init({
 
      target: this.editor.nativeElement,
 
     base_url: '/lib/tinymce/js/tinymce',
 
      suffix: '.min',
 
      license_key: 'gpl',
 
      promotion: false,
 
      branding: false,
 
      height: 450,
        // height: 450,
 
      toolbar_mode: 'wrap',
 
    plugins: [
      'advlist',
      'autolink',
      'lists',
      'link',
      'image',
      'charmap',
      'anchor',
      'searchreplace',
      'visualblocks',
      'code',
      'fullscreen',
      'insertdatetime',
      'media',
      'table',
      'preview',
      'help',
      'wordcount'
    ],
 
  toolbar:
    'undo redo | blocks | bold italic underline forecolor backcolor | ' +
    'alignleft aligncenter alignright alignjustify | ' +
    'bullist numlist outdent indent | link image media table | ' +
    'uploadFile | code fullscreen preview | removeformat | help',
     skin: 'oxide',
 
     content_style: `body { font-family: Roboto, "Helvetica Neue", sans-serif; font-size: 15px; line-height: 1.6; padding: 12px 16px; color: #212121; }
       .tinymce-file-attachment { display:inline-flex; align-items:center; gap:6px; padding:6px 14px; border-radius:6px; background:#eff6ff; color:#2563eb; border:1px solid #bfdbfe; text-decoration:none; font-weight:500; }
       .tinymce-file-ext { font-size:0.75em; opacity:0.7; }`,
 
      setup: (editor: any) => {
 
        this.currentEditor = editor;
 
       
 
        editor.on('init', () => {
          this.isEditorReady = true;
          editor.setContent(this.value || '');
        });
 
        editor.on('keyup change', () => {
 
          this.valueChange.emit(editor.getContent());
 
        });
 
        editor.ui.registry.addButton('uploadFile', {
 
          icon: 'upload',
 
          onAction: () => {
 
            this.fileInput.nativeElement.click();
 
          }
 
        });
 
      }
 
    });
 
  }
 
  uploadFile(event: any) {
 
    console.log(event.target.files);
 
  }
 
  ngOnDestroy() {
    this.isEditorReady = false;
    if (this.currentEditor) {
      this.currentEditor.destroy();
    }
  }
 
 
 
  
  // Called when user picks a file from the OS dialog
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file || !this.currentEditor) return;
 
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
 
    if (!allowedTypes.includes(file.type)) {
      // this.snackBar.open('Only PDF and DOCX files are allowed.', 'Close', { duration: 3000 });
      this.toast.error(
        'Only PDF and DOCX files are allowed.'
      );
      input.value = '';
      return;
    }
 
    // Create a temporary object URL and insert a download link into the editor
    const url  = URL.createObjectURL(file);
    const ext  = file.name.split('.').pop()?.toUpperCase() ?? 'FILE';
    const html = `<p>
      <a href="${url}" target="_blank" rel="noopener noreferrer" class="tinymce-file-attachment">
        📎 ${file.name} <span class="tinymce-file-ext">[${ext}]</span>
      </a>
    </p>`;
 
    this.currentEditor.insertContent(html);
 
    // Reset so the same file can be re-selected if needed
    input.value = '';
  }
}