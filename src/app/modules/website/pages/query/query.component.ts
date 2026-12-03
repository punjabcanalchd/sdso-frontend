import { FormSchema } from './../../../../core/models/form-schema.model';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs';
import { DynamicFormComponent } from '../../../../shared/components/dynamic-form/dynamic-form.component';
import { querySchema } from './query-form.schema';
import { ApiService } from '../../../../core/services/api.service';
import { LoaderService } from '../../../../core/services/loader.service';


@Component({
  selector: 'app-query',
  standalone: true,
  imports: [
    CommonModule,
    DynamicFormComponent
  ],
  templateUrl: './query.component.html',
  styleUrls: ['./query.component.scss']
})
export class QueryComponent {

  private apiService = inject(ApiService);
  private loaderService = inject(LoaderService);

  querySchema: FormSchema = querySchema;

  isSubmitting = false;

  /**
   * Submit query form.
   */
  onSubmit(formData: any): void {

    if (this.isSubmitting) {
      return;
    }

    const payload = {
      name: formData.name?.trim(),
      email: formData.email?.trim(),
      mobile: formData.mobile?.trim(),
      subject: formData.subject || null,
      address: formData.address || null,
      details: formData.details || null
    };

    this.isSubmitting = true;

    this.loaderService.show('Submitting your query...');

    this.apiService.post('/front/query', payload)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
          this.loaderService.hide();
        })
      )
      .subscribe({
        next: (response: any) => {

          if (response.success) {

            alert(response.message || 'Your query has been submitted successfully.');

            // Reset form after successful submission
            // See note below for reset implementation.
          }

        },
        error: (error: any) => {

          console.error('Query submission error:', error);

          const message =
            error.error?.message ||
            'Unable to submit your query. Please try again.';

          alert(message);
        }
      });
  }
}