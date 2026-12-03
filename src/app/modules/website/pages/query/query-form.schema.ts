import { FormSchema } from '../../../../core/models/form-schema.model';
import { CustomValidators } from '../../../../common/validation/custom-validators';

export const querySchema: FormSchema = {

//   layoutStyle: 'popup',

  submitLabel: 'Submit Query',

  submitIcon: 'bi bi-send',

  submitClass: 'btn-primary',

  fields: [

    // ==========================================
    // QUERY INFORMATION
    // ==========================================

    {
      name: 'query_heading',
      label: '',
      type: 'html',
      html: '<div class="font_color fw-bold text-uppercase small">Query Information</div>'
    },

    {
      type: 'text',
      name: 'name',
      label: 'Full Name',
      placeholder: 'Enter your full name',
      className: 'col-md-6',
      required: true
    },

    {
      type: 'email',
      name: 'email',
      label: 'Email Address',
      placeholder: 'Enter your email address',
      className: 'col-md-6',
      required: true
    },

    {
      type: 'text',
      name: 'mobile',
      label: 'Mobile Number',
      placeholder: 'Enter your mobile number',
      className: 'col-md-6',
      required: true,
      validators: [
        CustomValidators.positiveInt()
      ]
    },

    {
      type: 'text',
      name: 'subject',
      label: 'Subject',
      placeholder: 'Enter query subject',
      className: 'col-md-6'
    },

    {
      type: 'textarea',
      name: 'address',
      label: 'Address',
      placeholder: 'Enter your address',
      className: 'col-md-12'
    },

    {
      type: 'textarea',
      name: 'details',
      label: 'Query Details',
      placeholder: 'Enter your query details',
      className: 'col-md-12'
    }

  ]

};