import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-captcha',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslatePipe],
  templateUrl: './captcha.component.html',
  styleUrl: './captcha.component.scss'
})
export class CaptchaComponent {
  @Input() label: string = 'Captcha';
  @Input() placeholder: string = '';
  @Input() control!: FormControl;
  @Input() captchaImage: string | null = null;

  @Output() reloadCaptcha = new EventEmitter<void>();
}
