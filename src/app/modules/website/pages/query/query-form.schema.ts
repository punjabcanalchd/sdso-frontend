import { FormSchema } from '../../../../core/models/form-schema.model';
import { CustomValidators } from '../../../../common/validation/custom-validators';

export const querySchema: FormSchema = {

//   layoutStyle: 'popup',

  submitLabel: 'QUERY.SUBMIT',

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
      text: 'QUERY.INFO_HEADING'
    },

    {
      type: 'text',
      name: 'name',
      label: 'QUERY.FULL_NAME',
      placeholder: 'QUERY.ENTER_FULL_NAME',
      className: 'col-md-6',
      required: true
    },

    {
      type: 'email',
      name: 'email',
      label: 'QUERY.EMAIL',
      placeholder: 'QUERY.ENTER_EMAIL',
      className: 'col-md-6',
      required: true
    },

    {
      type: 'text',
      name: 'mobile',
      label: 'QUERY.MOBILE',
      placeholder: 'QUERY.ENTER_MOBILE',
      className: 'col-md-6',
      required: true,
      validators: [
        CustomValidators.positiveInt()
      ]
    },

    {
      type: 'text',
      name: 'subject',
      label: 'QUERY.SUBJECT',
      placeholder: 'QUERY.ENTER_SUBJECT',
      className: 'col-md-6'
    },

    {
      type: 'textarea',
      name: 'address',
      label: 'QUERY.ADDRESS',
      placeholder: 'QUERY.ENTER_ADDRESS',
      className: 'col-md-12'
    },

    {
      type: 'textarea',
      name: 'details',
      label: 'QUERY.DETAILS',
      placeholder: 'QUERY.ENTER_DETAILS',
      className: 'col-md-12'
    }

  ]

};