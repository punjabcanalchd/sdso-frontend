import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, HostListener } from '@angular/core';
import { FormGroup, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormSchema } from '../../../core/models/form-schema.model';
import { ThemeService } from '../../../core/services/theme.service';
import { buildFormGroup } from './dynamic-form.builder';
import { applyApiErrors, clearServerErrors } from './dynamic-form.errors';
import { getFormClasses, isInvalid, getErrorMessage } from './dynamic-form.utils';
import { ClearGlobalErrorOnFocusDirective } from "../../directives/app-clear-global-errors-on-focus.directive";
import { CaptchaComponent } from '../form-elements/captcha/captcha.component';
import { DatepickerComponent } from '../form-elements/datepicker/datepicker.component';
import { FormControl } from '@angular/forms';
import { SliderComponent } from '../form-elements/slider/slider.component';
import { ToggleComponent } from '../form-elements/toggle/toggle.component';
import { RangeComponent } from '../form-elements/range/range.component';
import { FileUploadComponent } from '../form-elements/file-upload/file-upload.component';
import { CustomValidators } from '../../../common/validation/custom-validators';
import { WizardStepperComponent } from '../../components/wizard/wizard-stepper.component';
import { CustomPermissionComponent } from '../form-elements/custom-permission/custom-permission.component';
import { TinymceEditorComponent } from '../tinymce-editor/tinymce-editor.component';
import { RoleAssignmentComponent } from '../form-elements/role-assignment/role-assignment.component';
import { TabsComponent } from '../tabs/tabs.component';
import { FormField } from '../../../core/models/form-schema.model';
import { LanguageService } from '../../../core/services/language.service';
import { TimePickerComponent } from '../form-elements/time-picker/time-picker.component';
import { MultiSelectDropdownComponent } from '../form-elements/multi-select-dropdown/multi-select-dropdown.component';
import { ToastService } from '../../../shared/services/toast.service';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterModule, ClearGlobalErrorOnFocusDirective, CaptchaComponent,
    DatepickerComponent, SliderComponent, ToggleComponent, RangeComponent, FileUploadComponent, WizardStepperComponent,
    CustomPermissionComponent, TinymceEditorComponent, RoleAssignmentComponent, TabsComponent, TimePickerComponent,
    MultiSelectDropdownComponent, TranslatePipe],

  templateUrl: './dynamic-form.component.html',
  styleUrls: ['./dynamic-form.component.scss']
})

export class DynamicFormComponent implements OnInit, OnChanges {

  /* ---------------- INPUTS (UI STATE) ---------------- */
  @Input() schema!: FormSchema;
  @Input() resendTimer = 0;
  @Input() initialValue: any = null; // New input for editing

  @Input() readOnly: boolean = false;   //  MUST EXIST

  @Input() captchaImage: string | null = null;
  @Input() captchaId: string | null = null; @Input() lockoutTimer = 0;
  @Input() isLocked = false;
  @Input() hideChrome: boolean = false;   //  new input


  @Input() fields: FormField[] = [];

  @Input() showTitle: boolean = true;
  activeTab = 'general';
  activeChildTab = 'general-english';
  private _formData: any = null;

  @Input() isEditMode = false;
  @Input() saveByTab = false;

  @Input()
  set formData(val: any) {

    this._formData = val;

    if (val && this.form) {

      const data = this.prepareInitialValue(val);
      this.form.patchValue(data);

    }
  }



  /* ---------------- OUTPUTS ---------------- */
  @Output() submitForm = new EventEmitter<any>();
  @Output() reloadCaptcha = new EventEmitter<void>();
  @Output() resendOtp = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @Output() permissionClick = new EventEmitter<void>();
  @Output() buttonClick = new EventEmitter<any>();
  @Output() formReady = new EventEmitter<FormGroup>();
  @Output() tabChange = new EventEmitter<string>();
  @Input() initialData: any;

  /* ---------------- INTERNAL STATE ---------------- */
  form!: FormGroup;
  loading = false;
  generalErrorMessage: string | null = null;
  currentTheme: any = '';
  showGeneralValidationError = false;

  constructor(
    private fb: FormBuilder,
    public themeService: ThemeService,
    private languageService: LanguageService,
    private toast: ToastService
  ) { }

  clearGlobalError(): void {
    // Clear only the global error
    this.generalErrorMessage = null;
    this.showGeneralValidationError = false;
  }

  ngOnInit() {
    this.initForm();


    // 1. Build the form
  this.form = buildFormGroup(this.fb, this.schema);

    // 2. Patch initial data
    if (this.initialValue) {

      const data = this.prepareInitialValue(this.initialValue);
      this.form.patchValue(data);
    }

    // // 3. Also handle initialData if provided
    // if (this.initialData) {

    //   const data = this.prepareInitialValue(this.initialData);
    //   this.form.patchValue(data);
    // }

  }



  ngOnChanges(changes: SimpleChanges): void {

  if (changes['schema'] && this.schema) {
    this.initForm();
    return;
  }

  if (
    (changes['initialValue'] ||
      changes['initialData'] ||
      changes['isEditMode']) &&
    this.form
  ) {
      if (this.initialValue) {
        const data = this.prepareInitialValue(this.initialValue);
        this.form.patchValue(data);
      }
  }

  if (changes['isEditMode']) {
    console.log('Dynamic Form Edit Mode:', this.isEditMode);
  }
}

  // ngOnChanges(changes: SimpleChanges): void {

  //   if (changes['schema'] && this.schema) {
  //     this.initForm();
  //     // 1. Build the form
  //     // this.form = buildFormGroup(this.fb, this.schema);

  //     // 2. Patch initial data
  //     if (this.initialValue) {

  //       const data = this.prepareInitialValue(this.initialValue);
  //       this.form.patchValue(data);
  //     }

  //     // 3. Also handle initialData if provided
  //     if (this.initialData) {

  //       const data = this.prepareInitialValue(this.initialData);
  //       this.form.patchValue(data);
  //     }

  //   }

  //   if (changes['initialData'] && !changes['schema'] && this.form) {
  //     const data = this.prepareInitialValue(changes['initialData'].currentValue);
  //     this.form.patchValue(data);
  //   }

  //   if (changes['initialValue'] && !changes['schema'] && this.form) {
  //     const data = this.prepareInitialValue(changes['initialValue'].currentValue);
  //     this.form.patchValue(data);
  //   }

  //   if (changes['isEditMode']) {
  //    console.log('Dynamic Form Edit Mode:', this.isEditMode);
  //   }
  // }
  //   ngOnChanges(changes: SimpleChanges): void {

  //     if (changes['schema'] && this.schema) {
  //       this.initForm();
  //       return;
  //     }

  //     if (changes['initialValue'] && !changes['initialValue'].firstChange) {

  //       if (this.form) {

  //         const data = this.prepareInitialValue(
  //           changes['initialValue'].currentValue
  //         );



  //         this.form.patchValue(data, {
  //           emitEvent: false
  //         });

  //       }

  //     }

  //     if (changes['initialData'] && this.form) {

  //       const data = this.prepareInitialValue(
  //         changes['initialData'].currentValue
  //       );



  //       this.form.patchValue(data);

  //     }

  //   }
  /**
   * Logic to build the form group and patch values if they exist.
   */


  private initForm(): void {

    this.form = buildFormGroup(this.fb, this.schema);

    if (this.initialValue) {
      const data = this.prepareInitialValue(this.initialValue);
      this.form.patchValue(data);

    }

    if (this.initialData) {

      const data = this.prepareInitialValue(this.initialData);
      this.form.patchValue(data);
    }

    if (this._formData) {

      const data = this.prepareInitialValue(this._formData);
      this.form.patchValue(data);
    }
    setTimeout(() => {
      this.formReady.emit(this.form);
    });
  }


  /* ---------------- API STATE ---------------- */
  setLoading(state: boolean) {
    this.loading = state;
    state ? this.form.disable() : this.form.enable();
  }

  setApiErrors(errors: any[] | null, message?: string) {
    this.generalErrorMessage = message || null;
    applyApiErrors(this.form, errors, msg => {
      this.generalErrorMessage = msg;
    });
  }

  /* ---------------- FORM SUBMIT ---------------- */
  onSubmit(): void {
    this.generalErrorMessage = null;
    clearServerErrors(this.form);

    const isTabScoped = this.saveByTab || this.schema?.saveByTab;

    if (isTabScoped && this.activeTab) {
      // Validate ONLY controls in the active tab
      const activeTabFields = (this.schema?.fields || []).filter(
        field => field.tab === this.activeTab || (this.activeChildTab && field.tab === this.activeChildTab)
      );

      let hasError = false;
      for (const field of activeTabFields) {
        if (!this.isFieldVisible(field)) continue;
        const control = this.form.get(field.name);
        if (control && control.invalid) {
          control.markAsTouched();
          hasError = true;
        }
      }

      if (hasError) {
        this.toast.show('warning', 'Please fill all required fields in this section.', 4000);
        return;
      }

      // Collect ONLY the active tab's values
      const activeValues: any = {};
      for (const field of activeTabFields) {
        activeValues[field.name] = this.form.get(field.name)?.value;
      }

      this.submitForm.emit({
        ...activeValues,
        _activeTab: this.activeTab,
        activeTab: this.activeTab
      });
      return;
    }

    // Get the complete form data
    const formValue = this.form.getRawValue();
    // Validate only visible fields
    const allFields = this.schema?.steps
      ? this.schema.steps.flatMap(step => step.fields)
      : this.schema?.fields || [];

    let hasVisibleInvalidField = false;
    for (const field of allFields) {
      if (!this.isFieldVisible(field)) {
        continue;
      }
      const control = this.form.get(field.name);

       console.log('Invalid Field:', field.name);
    console.log('Field Configuration:', field);
    // console.log('Control Errors:', control.errors);
    console.log('Is Edit Mode:', this.isEditMode);

      if (control && control.invalid) {
        control.markAsTouched();
        hasVisibleInvalidField = true;
      }
    }

    if (hasVisibleInvalidField) {
      this.showMissingFieldsWarning();
      return;
    }

    this.showGeneralValidationError = false;
    const languageData = this.prepareLanguageData();

    // Send complete form data
    this.submitForm.emit({
      ...formValue,
      languages: languageData
    });

    // this.submitForm.emit(formValue);
  }

  onReloadCaptcha() {
    this.reloadCaptcha.emit();
  }


  private showMissingFieldsWarning(): void {

  const allFields = this.schema?.steps
    ? this.schema.steps.flatMap(step => step.fields)
    : this.schema?.fields || [];

  if (!allFields.length) {
    this.toast.show('warning', 'Please fill all required fields.', 4000);
    return;
  }

  const invalidFields = allFields.filter(field => {
    const control = this.form.get(field.name);
    return control?.invalid;
  });

  // File upload component already displays its own validation errors.
  const nonFileInvalidFields = invalidFields.filter(
    field => field.type !== 'file'
  );

  // Show generic warning only when other fields are invalid.
  if (nonFileInvalidFields.length > 0) {
    this.toast.show('warning', 'Please fill all required fields.', 4000);
  }
}


  // private showMissingFieldsWarning(): void {
  //   if (!this.schema?.fields?.length) {
  //     this.toast.show('warning', 'Please fill all required fields.', 4000);
  //     return;
  //   }

  //   const invalidTabs = new Map<string, string>();

  //   const getTabLabel = (tabId: string): string => {
  //     const lower = tabId.toLowerCase();
  //     if (lower.includes('punjabi') || lower.endsWith('-pb')) {
  //       return 'Punjabi';
  //     }
  //     if (lower.includes('english') || lower.endsWith('-en')) {
  //       return 'English';
  //     }

  //     if (this.schema.tabs) {
  //       for (const t of this.schema.tabs) {
  //         if (t.id === tabId) return t.label || tabId;
  //         if (t.tabs) {
  //           for (const child of t.tabs) {
  //             if (child.id === tabId) return child.label || tabId;
  //           }
  //         }
  //       }
  //     }
  //     return tabId;
  //   };

  //   for (const field of this.schema.fields) {
  //     if (!this.isFieldVisible(field)) {
  //       continue;
  //     }

  //     const control = this.form.get(field.name);
  //     if (control && control.invalid) {
  //       if (field.tab) {
  //         invalidTabs.set(field.tab, getTabLabel(field.tab));
  //       }
  //     }
  //   }

  //   if (invalidTabs.size > 0) {
  //     const labels = Array.from(invalidTabs.values());
  //     let message = '';

  //     if (labels.includes('English') && labels.includes('Punjabi')) {
  //       message = 'Fill required fields in English and Punjabi sections.';
  //     } else if (labels.includes('Punjabi')) {
  //       message = 'Fill required fields in Punjabi section.';
  //     } else if (labels.includes('English')) {
  //       message = 'Fill required fields in English section.';
  //     } else {
  //       const sectionText = labels.length === 1 ? `${labels[0]} section` : `${labels.join(' and ')} sections`;
  //       message = `Fill required fields in ${sectionText}.`;
  //     }

  //     this.toast.show('warning', message, 4000);

  //     // Auto-switch to the first invalid tab so the user sees the missing fields
  //     const firstInvalidTabId = Array.from(invalidTabs.keys())[0];
  //     if (firstInvalidTabId && this.activeChildTab !== firstInvalidTabId) {
  //       if (this.schema.tabs) {
  //         for (const parent of this.schema.tabs) {
  //           if (parent.tabs?.some(c => c.id === firstInvalidTabId)) {
  //             this.activeTab = parent.id;
  //             break;
  //           }
  //         }
  //       }
  //       this.activeChildTab = firstInvalidTabId;
  //     }
  //   } else {
  //     this.toast.show('warning', 'Please fill all required fields.', 4000);
  //   }
  // }

  /* ---------------- TEMPLATE HELPERS ---------------- */
  getFormClasses = () => getFormClasses(this.schema);
  isInvalid = (field: string) => isInvalid(this.form, field);
  getErrorMessage = (field: string) => getErrorMessage(this.form, field);

  getControl(name: string): FormControl {
    return this.form.get(name) as FormControl;
  }



  get inputClasses() {
    return {
      'input-popup': this.schema.layoutStyle === 'popup',
      'input-minimal': this.schema.layoutStyle === 'minimal',
      'input-compact': this.schema.layoutStyle === 'compact',
      'input-creative': this.schema.layoutStyle === 'creative',
      'input-elegant': this.schema.layoutStyle === 'elegant',
      'input-modern': this.schema.layoutStyle === 'modern' || !this.schema.layoutStyle
    };
  }





  // onFileSelect(event: Event, field: any) {
  //   const file = (event.target as HTMLInputElement).files?.[0];
  //   if (file) {
  //     this.form.patchValue({ [field.name]: file });
  //   }
  // }

  onOtpInput(event: any, field: any, index: number) {
    // optional OTP aggregation logic
  }


  onMultiCheckboxChange(fieldName: string, optionValue: any, event: any) {
    const control = this.form.get(fieldName);
    const currentValues = Array.isArray(control?.value) ? [...control.value] : [];

    if (event.target.checked) {
      // Add if not present
      if (!currentValues.includes(optionValue)) {
        control?.setValue([...currentValues, optionValue]);
      }
    } else {
      // Remove if present
      control?.setValue(currentValues.filter(val => val !== optionValue));
    }

    control?.markAsDirty();
    control?.markAsTouched();
  }

  // ADD ALL METHODS HERE ↓
  isReadOnly(field: any): boolean {
    return field.readonly || field.readOnly || false;
  }

  /* ---------------- WIZARD ---------------- */

  currentStep = 0;

  get isWizard(): boolean {
    return !!this.schema.steps;
  }

  get steps() {
    return this.schema.steps || [];
  }

  get currentFields() {
    return this.steps[this.currentStep]?.fields || [];
  }

  nextStep() {
    let valid = true;

    this.currentFields.forEach((field: any) => {
      const control = this.form.get(field.name);

      control?.markAsTouched();

      if (control?.invalid) {
        valid = false;
      }
    });

    if (valid && this.currentStep < this.steps.length - 1) {
      this.currentStep++;
    }
  }

  prevStep() {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  isCurrentStepValid(): boolean {
    return this.currentFields.every(field => {
      const control = this.form.get(field.name);
      // Use !invalid instead of .valid — a field should only block
      // navigation when it is definitively INVALID (has errors).
      // .valid is false for PENDING and DISABLED states too, which
      // causes false negatives for auto-filled / disabled fields.
      return !control || !control.invalid;
    });
  }

  onBlur(event: Event, field: any): void {

    if (!field.maskOnBlur) return;

    const input = event.target as HTMLInputElement;
    const control = this.form.get(field.name);

    if (!control || !control.valid) return;

    // Display only masked text
    input.value = CustomValidators.maskIdProof(control.value);
  }

  onFocus(event: Event, field: any): void {

    if (!field.maskOnBlur) return;

    const input = event.target as HTMLInputElement;
    const control = this.form.get(field.name);

    if (!control) return;

    input.value = control.value;
  }

  getFieldClass(field: any): string {
    if (field.className) {
      return field.className;
    }

    if (field.type === 'html') {
      return 'col-12';
    }
    if (this.isWizard) {
      return 'col-md-6';
    }

    if (this.schema?.isMultiFormWizard) {
      return 'col-md-4';
    }

    if (this.schema?.layoutStyle === 'compact') {
      return 'col-md-6';
    }

    return 'col-12';
  }

  handleButtonClick(button: any) {
    this.buttonClick.emit({
      action: button.action,
      formValue: this.form.value
    });

  }

  limitMobileLength(event: Event, field: any): void {
    if (field.name === 'mobileNumber' || field.name === 'mobile_number') {
      const input = event.target as HTMLInputElement;

      if (input.value.length > 10) {
        input.value = input.value.slice(0, 10);
        this.form.get(field.name)?.setValue(input.value, {
          emitEvent: false
        });
      }
    }
  }

  preventInvalidNumberChars(event: KeyboardEvent, field: any): void {
    const input = event.target as HTMLInputElement;
    const maxLength = field.max || ((field.name === 'mobileNumber' || field.name === 'mobile_number') ? 10 : null);

    // 1. If it's a mobile number, strictly block 'e', plus, minus, and decimals!
    if (field.name === 'mobileNumber' || field.name === 'mobile_number') {
      if (['e', 'E', '+', '-', '.'].includes(event.key)) {
        event.preventDefault();
        return;
      }
    } else {
      if (['e', 'E'].includes(event.key)) {
        event.preventDefault();
        return;
      }
    }

    if (maxLength && input.value.length >= maxLength) {
      const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'];
      if (!allowedKeys.includes(event.key)) {
        event.preventDefault();
      }
    }
  }

  get hasSingleButton(): boolean {
    return (this.schema?.buttons?.length ?? 0) === 1;
  }

  get hasMultipleButtons(): boolean {
    return (this.schema?.buttons?.length ?? 0) > 1;
  }

  goToStep(stepIndex: number) {
    if (stepIndex < this.currentStep) {
      this.currentStep = stepIndex;
    }
  }


  submitCurrentForm(): boolean {

  const allFields = this.schema?.steps
    ? this.schema.steps.flatMap(step => step.fields)
    : this.schema?.fields || [];

  if (this.form.invalid) {

    this.form.markAllAsTouched();

    let hasRequiredFieldError = false;

    for (const field of allFields) {

      const control = this.form.get(field.name);

      if (!control || !control.invalid) {
        continue;
      }

      console.log('Invalid Field:', field.name);
      console.log('Errors:', control.errors);

      // File errors are already displayed by FileUploadComponent.
      if (field.type === 'file') {
        continue;
      }

      hasRequiredFieldError = true;
    }

    // Show generic message only for non-file invalid fields.
    this.showGeneralValidationError = hasRequiredFieldError;

    return false;
  }

  this.showGeneralValidationError = false;

  this.submitForm.emit(this.form.getRawValue());

  return true;
}
  
  // submitCurrentForm(): boolean {
  //   const allFields = this.schema?.steps
  //     ? this.schema.steps.flatMap(step => step.fields)
  //     : this.schema?.fields || [];

  //   let hasVisibleInvalidField = false;
  //   for (const field of allFields) {
  //     if (!this.isFieldVisible(field)) {
  //       continue;
  //     }
  //     const control = this.form.get(field.name);
  //     if (control && control.invalid) {
  //       control.markAsTouched();
  //       hasVisibleInvalidField = true;
  //     }
  //   }

  //   if (hasVisibleInvalidField) {
  //     this.showMissingFieldsWarning();
  //     return false;
  //   }

  //   this.submitForm.emit(this.form.getRawValue());
  //   return true;
  // }

  validateCurrentForm(): boolean {
    this.form.markAllAsTouched();
    return this.form.valid;
  }

  shouldShowSubmitButton(): boolean {

    if (this.schema?.isMultiFormWizard) {
      return false;
    }

    if (this.schema?.buttons?.length) {
      return false;
    }

    if (!this.isWizard) {
      return true;
    }

    return this.currentStep === this.steps.length - 1;
  }


  isFieldInActiveTab(field: any): boolean {
    // Existing fields without a tab remain visible
    if (!field.tab) {
      return true;
    }

    // If the form doesn't use tabs, don't change existing behavior
    if (!this.schema.tabs?.length) {
      return true;
    }

    // Only tab-specific fields are filtered (supports nested tabs and single-level tabs)
    return field.tab === this.activeChildTab || (!this.activeChildTab && field.tab === this.activeTab);
  }

  isFieldVisible(field: any): boolean {
    if (!field.visibleWhen) {
      return true;
    }

    const condition = field.visibleWhen;
    const targetControl = this.form.get(condition.field);

    if (!targetControl) {
      return false;
    }

    const currentValue = targetControl.value;

    if (Array.isArray(condition.value)) {
      return condition.value.some((v: any) => v == currentValue);
    }

    return currentValue == condition.value;
  }

  forceNumericText(event: Event, field: any): void {
    if (field.name === 'mobileNumber' || field.name === 'mobile_number') {
      const input = event.target as HTMLInputElement;

      const numbersOnly = input.value.replace(/[^0-9]/g, '');

      if (input.value !== numbersOnly) {
        input.value = numbersOnly;
        this.form.get(field.name)?.setValue(numbersOnly, { emitEvent: false });
      }
    }
  }




  onTabChange(tab: string): void {
    this.activeTab = tab;
    this.tabChange.emit(tab);
  }

  onChildTabChange(childTab: string): void {
    this.activeChildTab = childTab;
    this.tabChange.emit(childTab);
  }


  // add checkbox english to punjabi 

  private copyEnglishToPunjabi(): void {

    const allFields: FormField[] = this.schema.fields ?? [];

    const englishFields = allFields.filter(
      field => field.tab === 'general-english' || field.tab === 'en'
    );

    const punjabiFields = allFields.filter(
      field => field.tab === 'general-punjabi' || field.tab === 'pb'
    );

    const values: Record<string, any> = {};

    for (const englishField of englishFields) {

      if (!englishField.copyKey) {
        continue;
      }

      const punjabiField = punjabiFields.find(
        field => field.copyKey === englishField.copyKey
      );

      if (!punjabiField) {
        continue;
      }

      values[punjabiField.name] =
        this.form.get(englishField.name)?.value || '';
    }

    this.form.patchValue(values);
  }


  onSameAsEnglishChange(checked: boolean): void {
    if (checked) {
      this.copyEnglishToPunjabi();
    }
  }

  onCheckboxChange(field: FormField, checked: boolean): void {

    switch (field.name) {

      case 'same_as_english_pb':
        if (checked) {
          this.copyEnglishToPunjabi();
        }
        break;

      // future special checkboxes can be added here
    }
  }

  private prepareInitialValue(data: any): any {

    const result: any = {};

    if (!Array.isArray(data)) {
      return data || {};
    }

    for (const row of data) {

      if (
        row.language_id ===
        this.languageService.getCurrentLanguageId()
      ) {
        result.name_en = row.name ?? '';
        result.description_en = row.description ?? '';
      }

      // if (
      //   row.language_id ===
      //   this.languageService.getCurrentLanguageId('pb')
      // ) {
      //   result.name_pb = row.name ?? '';
      //   result.description_pb = row.description ?? '';
      // }
    }

    return result;
  }


  onEditorValueChange(fieldName: string, value: string): void {

    const control = this.form.get(fieldName);

    if (!control) {
      console.error(`Editor control not found: ${fieldName}`);
      return;
    }

    control.setValue(value);
    control.markAsDirty();
  }




  private prepareLanguageData(): any[] {

    const value = this.form.getRawValue();

    return [
      {
        language_id: this.languageService.getCurrentLanguageId(),
        name: value.name_en ?? '',
        description: value.description_en ?? ''
      },
      // {
      //   language_id: this.languageService.getCurrentLanguageId(),
      //   name: value.name_pb ?? '',
      //   description: value.description_pb ?? ''
      // }
    ];
  }

}