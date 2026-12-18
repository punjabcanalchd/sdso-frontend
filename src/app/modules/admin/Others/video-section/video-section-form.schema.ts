import { FormSchema } from '../../../../core/models/form-schema.model';

export const videoSectionSchema: FormSchema = {
  layoutStyle: 'popup',
  submitLabel: 'Update',
  submitIcon: 'bi bi-floppy',
  submitClass: 'btn-primary',
  tabs: [
    {
      id: 'en',
      label: 'EN'
    },
    {
      id: 'pb',
      label: 'PB'
    }
  ],
  fields: [
    // Language-scoped Description Tabs (EN / PB)
    {
      type: 'textarea',
      name: 'description_en',
      label: 'Description',
      tab: 'en',
      languageCode: 'en',
      languageId: 1,
      required: true,
      className: 'col-12',
      placeholder: 'Enter English description',
      copyKey: 'description'
    },
    {
      type: 'checkbox',
      name: 'same_as_english_pb',
      label: '',
      tab: 'pb',
      languageCode: 'pb',
      languageId: 2,
      text: 'Same as English',
      className: 'col-12'
    },
    {
      type: 'textarea',
      name: 'description_pb',
      label: 'Description',
      tab: 'pb',
      languageCode: 'pb',
      languageId: 2,
      required: true,
      className: 'col-12',
      placeholder: 'Enter Punjabi description',
      copyKey: 'description'
    },

    // Common Fields (always visible)
    {
      type: 'text',
      name: 'name',
      label: 'Name',
      className: 'col-md-6',
      required: true,
      placeholder: 'Enter video title'
    },
    {
      type: 'select',
      name: 'video_type',
      label: 'Video Type',
      className: 'col-md-6',
      required: true,
      placeholder: 'Please select',
      options: [
        { label: 'Youtube', value: 'youtube' },
        { label: 'Local', value: 'local' }
      ]
    },
    {
      type: 'text',
      name: 'link',
      label: 'YouTube Video Link',
      className: 'col-md-6',
      required: true,
      placeholder: 'https://www.youtube.com/watch?v=...',
      visibleWhen: {
        field: 'video_type',
        value: 'youtube'
      }
    },
    {
      type: 'file',
      name: 'video_file',
      label: 'Video',
      className: 'col-md-6',
      accept: '.mp4,.webm,.ogg,.mov',
      allowedExtensions: ['mp4', 'webm', 'ogg', 'mov'],
      maxSizeMB: 50,
      visibleWhen: {
        field: 'video_type',
        value: 'local'
      }
    },
    {
      type: 'file',
      name: 'image',
      label: 'Thumbnail Image',
      className: 'col-md-6',
      accept: '.jpg,.jpeg,.png,.webp,.gif',
      allowedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
      maxSizeMB: 5
    },
    {
      type: 'select',
      name: 'status',
      label: 'Status',
      className: 'col-md-6',
      required: true,
      placeholder: 'Select Status',
      options: [
        { label: 'Active', value: true },
        { label: 'Inactive', value: false }
      ]
    }
  ]
};
