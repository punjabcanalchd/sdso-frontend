import { AfterViewInit, OnInit, Component, ViewChild, ChangeDetectorRef } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/auth/auth.service';
import { DynamicFormComponent } from '../../../shared/components/dynamic-form/dynamic-form.component';
import { FormSchema } from '../../../core/models/form-schema.model';
import { CustomValidators } from '../../../common/validation/custom-validators';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { AccessibilityBarComponent } from '../../../shared/components/accessibility-bar/accessibility-bar.component';
import { TickerComponent } from '../../../shared/components/ticker/ticker.component';
import { APP_ASSETS } from '../../../core/constants/app-assets';
import { EncryptionService } from '../../../core/services/encrypt.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ConfigService } from '../../../core/services/config.service';
import { AdminConfig } from '../../../core/models/admin-config.model';

/**
 * LoginComponent
 * -----------------------------------------------------------------------------
 * Implements a professional-grade authentication flow:
 *
 * 1. Username + password + CAPTCHA login
 * 2. OTP verification
 * 3. OTP resend with backend-authoritative cooldown & lockout
 *
 * SECURITY PRINCIPLES:
 * - Backend is the single source of truth
 * - Frontend timers are UX-only
 * - resend_attempts is NEVER trusted from frontend
 * - retry_after is always taken from backend
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DynamicFormComponent,
    CommonModule,
    RouterLink,
    HeaderComponent,
    FooterComponent,
    AccessibilityBarComponent,
    TickerComponent,
    TranslateModule,
    TranslatePipe,
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, AfterViewInit {

  captchaImage: string | null = null;
  captchaId: string | null = null;
  APP_ASSETS = APP_ASSETS;

  // Admin Captcha configuration flag
  setcaptchaFromAdmin: boolean = true;

  /* --------------------------------------------------------------------------
   * View References
   * ------------------------------------------------------------------------ */
  @ViewChild(DynamicFormComponent)
  dynamicForm!: DynamicFormComponent;
  maskedMobile: string | null = null;

  constructor(
    private auth: AuthService,
    private configService: ConfigService,
    private encryptService: EncryptionService,
    private router: Router,
    private toast: ToastService,
    private cdr: ChangeDetectorRef,
    private translate: TranslateService,
  ) {}

  ngAfterViewInit(): void {
    this.updateLoginSchema();
  }

  ngOnInit(): void {
    this.updateLoginSchema();

    if (this.setcaptchaFromAdmin) {
      this.loadCaptcha();
    }
  }

  loadCaptcha(): void {
    if (!this.setcaptchaFromAdmin) {
      return;
    }

    this.auth.loadCaptcha().subscribe(
      (res: { image: string; captchaId: string }) => {
        this.captchaImage = res.image;
        this.captchaId = res.captchaId;
        this.cdr.detectChanges();
      }
    );
  }

  /* --------------------------------------------------------------------------
   * FORM SCHEMAS
   * ------------------------------------------------------------------------ */

  /** Login form schema */
  loginSchema: FormSchema = {
    layoutStyle: 'minimal',
    submitLabel: 'LOGIN.SUBMIT',
    submitIcon: 'bi bi-box-arrow-in-right ',
    submitClass: 'btn-primary-govt',
    captcha: { enabled: this.setcaptchaFromAdmin },
    forgotPassword: {
      enabled: true,
      text: 'LOGIN.FORGOT_PASSWORD',
      route: '/auth/forgot-password',
      class: 'text-decoration-none small font_color',
    },
    fields: [
      {
        name: 'hrmscode',
        label: 'LOGIN.HRMS_CODE',
        type: 'text',
        icon: 'bi bi-person',
        placeholder: 'LOGIN.ENTER_HRMS_CODE',
        required: true,
        inputClass: 'pe-5 ps-5 pe-5',
        validationMessages: {
          required: 'LOGIN.HRMS_CODE_REQUIRED'
        },
        validators: [CustomValidators.digitsOnly()],
        updateOn: 'change'
      },
      {
        name: 'password',
        label: 'LOGIN.PASSWORD',
        placeholder: 'LOGIN.ENTER_PASSWORD',
        icon: 'bi bi-lock',
        required: true,
        inputClass: 'pe-5 ps-5 pe-5',
        type: 'password',
        validators: [CustomValidators.password()],
        updateOn: 'change'
      }
    ],
  };

  loadAdminConfig(): void {
    this.configService.getConfig().subscribe({
      next: (config: AdminConfig) => {
        this.setcaptchaFromAdmin = config.captchaEnabled;
        this.updateLoginSchema();

        if (this.setcaptchaFromAdmin) {
          this.loadCaptcha();
        }
      },
      error: (err: any) => {
        console.error(err);
      }
    });
  }

  updateLoginSchema(): void {
    // Remove existing captcha field
    this.loginSchema.fields =
      this.loginSchema.fields?.filter(
        (field) => field.type !== 'captcha'
      );

    // Add captcha field if enabled
    if (this.setcaptchaFromAdmin) {
      this.loginSchema.fields?.push({
        name: 'captcha_input',
        label: 'LOGIN.CAPTCHA',
        placeholder: 'LOGIN.ENTER_CAPTCHA',
        type: 'captcha',
        validators: [CustomValidators.captcha()],
        required: true,
        updateOn: 'change'
      });
    }

    this.loginSchema.captcha = {
      enabled: this.setcaptchaFromAdmin
    };
  }

  /* --------------------------------------------------------------------------
   * LOGIN SUBMIT
   * ------------------------------------------------------------------------ */
  onSubmit(value: any): void {
    const rawValue = this.dynamicForm.form.getRawValue();
    const encryptPassword = this.encryptService.encrypt(rawValue.password);

    this.dynamicForm.setLoading(true);

    const payload: any = {
      hrmscode: rawValue.hrmscode,
      password: encryptPassword,
      captcha_input: rawValue.captcha_input,
      captcha_id: this.captchaId
    };

    if (this.setcaptchaFromAdmin) {
      payload.captcha_input = rawValue.captcha_input;
      payload.captcha_id = this.captchaId;
    }

    this.auth.login(payload).subscribe({
      next: (response: any) => {
        this.dynamicForm.setLoading(false);
        this.toast.show('success', response?.message || this.translate.instant('LOGIN.SUCCESS'));
        this.router.navigateByUrl(this.auth.getDashboardRoute());
      },
      error: (error: any) => {
        this.dynamicForm.setLoading(false);

        let errorMessage = this.translate.instant('LOGIN.FAILED');
        const message = (error.error?.message || '').toLowerCase();

        if (error.status === 401) {
          errorMessage = error.error?.message || this.translate.instant('LOGIN.INVALID_CREDENTIALS');
          this.toast.show('error', errorMessage);

          this.dynamicForm.form.patchValue({
            password: '',
            captcha_input: ''
          });
          this.loadCaptcha();
        } else if (error.status === 400) {
          const isCaptchaError =
            message.includes('captcha') || message.includes('expired');

          if (isCaptchaError) {
            errorMessage = this.translate.instant('LOGIN.CAPTCHA_EXPIRED');
            this.loadCaptcha();
          } else {
            errorMessage = error.error?.message || this.translate.instant('LOGIN.INVALID_REQUEST');
            this.loadCaptcha();
          }

          this.toast.show('error', errorMessage, 3000);

          this.dynamicForm.form.patchValue({
            captcha_input: ''
          });
        } else if (error.status === 429) {
          errorMessage =
            error.error?.message || this.translate.instant('LOGIN.TOO_MANY_ATTEMPTS');

          this.toast.show('error', errorMessage, 3000);
          this.loadCaptcha();
        } else {
          errorMessage =
            error.error?.message || error.message || this.translate.instant('LOGIN.UNEXPECTED_ERROR');
          console.error('Error details status==:', error.error);

          this.toast.show('error', errorMessage, 3000);

          this.loadCaptcha();

          this.dynamicForm.form.patchValue({
            captcha_input: ''
          });
        }
      }
    });
  }
}
