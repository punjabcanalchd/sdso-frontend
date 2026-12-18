import { Slider } from './../../core/models/slider.model';
import { Component, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';
import { Dashboard } from './dashboard/dashboard.component';
import { AdminLayout } from '../../layouts/admin-layout/admin-layout';
import { MenuManagementComponent } from './common/menu/menu-managment/menu-managment.component';
import { Users } from './common/users/users-list/users-list.component';
import { Roles } from './common/roles/roles-list/roles-list.component';
import { States } from './masters/states/states.component';
import { Districts } from './masters/districts/districts.component';
import { DesignationsComponent } from './masters/designations/designations.component';
import { DivisionsComponent } from './masters/divisions/divisions.component';
import { CirclesComponent } from './masters/circles/circles.component';
import { OfficesComponent } from './masters/offices/offices.component';
import { SubDivisionsComponent } from './masters/sub-divisions/sub-divisions.component';
import { OfficeHierarchyComponent } from './masters/office-hierarchy/office-hierarchy.component';
import { DamHeadworksComponent } from './sdso/dam-headworks/dam-headworks.component';
import { DamHeadworksReadingsComponent } from './sdso/dam-headworks-readings/dam-headworks-readings.component';
import { ExceptionLogsComponent } from './log-management/exception-logs/exception-logs.component';
import { ActivityLogsComponent } from './log-management/activity-logs/activity-logs.component';
import { ActivityLogDetailsComponent } from './log-management/activity-logs/activity-log-detail/activity-log-detail.component';
import { ExceptionLogDetailComponent } from './log-management/exception-logs/exception-log-detail/exception-log-detail.component';
import { MenuFormComponent } from './common/menu/menu-form/menu-form.component';
import { NoticeboardListComponent } from './common/noticeboard/noticeboard-list.component';
import { EmailTemplatesListComponent } from './Others/email-templates-list/email-templates-list.component';
import { SmsTemplatesListComponent } from './Others/sms-templates-list/sms-templates-list.component';
import { SandesTemplatesListComponent } from './Others/sandes-templates-list/sandes-templates-list.component';
import { MediaCategoriesListComponent } from './Others/media-categories-list/media-categories-list.component';
import { NoticeboardCategoriesListComponent } from './Others/noticeboard-categories-list/noticeboard-categories-list.component';
import { TranslationsListComponent } from './Others/translations/translations-list.component';
import { AdditionalRolesListComponent } from './common/additional-roles/additional-roles-list.component';
import { PagesComponent } from './Others/pages/pages-list.component';
import { SlidersListComponent } from './Others/slider/slider.component';
import { SliderImageComponent } from './Others/slider-image/slider-image.component';
import { VideoSectionComponent } from './Others/video-section/video-section.component';
import { SettingsComponent } from './settings/settings.component';
import { ClientQueriesListComponent } from './Others/client-queries-list/client-queries-list.component';


const routes: Routes = [
  {
    path: '',
    component: AdminLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard, title: 'Dashboard – Admin' },

      { path: 'pages', component: PagesComponent, title: 'Pages' },
      { path: 'page', redirectTo: 'pages', pathMatch: 'full' },
      { path: 'users', component: Users, title: 'Users - Admin' },

      { path: 'sliders', component: SlidersListComponent, title: 'Slider' },
      { path: 'slider', redirectTo: 'sliders', pathMatch: 'full' },

      { path: 'yt-section', component: VideoSectionComponent, title: 'Video Section – Admin' },
      { path: 'video-section', redirectTo: 'yt-section', pathMatch: 'full' },
      { path: 'youtube-section', redirectTo: 'yt-section', pathMatch: 'full' },

      // =========================
      // Slider Images
      // =========================
      { path: 'slider-image/:slider_id/create', component: SliderImageComponent, title: 'Add Slider Image' },
      // { path: 'slider-image/edit/:id', component: SliderImageComponent, title: 'Edit Slider Image' },
      // {  path: 'slider-image/:sliderId/edit/:sliderImageId',  component: SliderImageComponent, title: 'Edit Slider Image'},
      { path: 'slider-image/:slider_id', component: SliderImageComponent, title: 'Slider Images' },





      { path: 'users', component: Users, title: 'Users – Admin' },
      { path: 'user-role', redirectTo: 'roles', pathMatch: 'full' },

      { path: 'roles', component: Roles, title: 'Roles – Admin' },

      { path: 'states', component: States, title: 'States – Admin' },
      { path: 'districts', component: Districts, title: 'Districts – Admin' },

      { path: 'officehierarchy', component: OfficeHierarchyComponent, title: 'OfficeHierarchy – Admin' },
      { path: 'designation', component: DesignationsComponent, title: 'Designations – Admin' },
      { path: 'circles', component: CirclesComponent, title: 'Circles – Admin' },
      { path: 'divisions', component: DivisionsComponent, title: 'Divisions – Admin' },
      { path: 'subdivisions', component: SubDivisionsComponent, title: 'SubDivisions – Admin' },
      { path: 'offices', component: OfficesComponent, title: 'Offices – Admin' },
      { path: 'menu-management', component: MenuManagementComponent, title: 'Menu Management – Admin' },
      { path: 'dam-headworks', component: DamHeadworksComponent, title: 'Dam HeadWorks – Admin' },
      { path: 'damheadworks', component: DamHeadworksComponent, title: 'Dam HeadWorks – Admin' },
      { path: 'damdailyreading', component: DamHeadworksReadingsComponent, title: 'Dam Daily Readings – Admin' },
      { path: 'exception-log', component: ExceptionLogsComponent, title: 'Exception Logs – Admin' },
      { path: 'exception-log/:id', component: ExceptionLogDetailComponent, title: 'Exception Log Details – Admin' },
      { path: 'logs', component: ActivityLogsComponent, title: 'Activity Logs – Admin' },
      { path: 'logs/:id', component: ActivityLogDetailsComponent, title: 'Activity Log Details – Admin' },
      { path: 'menus', redirectTo: 'menu-management', pathMatch: 'full' },
      { path: 'additionalroles', component: AdditionalRolesListComponent, title: 'Additional Roles – Admin' },
      { path: 'noticeboard', component: NoticeboardListComponent, title: 'Notice Board – Admin' },
      { path: 'email-template', component: EmailTemplatesListComponent, title: 'Email Templates – Admin' },
      { path: 'sms-template', component: SmsTemplatesListComponent, title: 'SMS Templates – Admin' },
      { path: 'sms-templates', redirectTo: 'sms-template', pathMatch: 'full' },
      { path: 'sandes-template', component: SandesTemplatesListComponent, title: 'Sandes Templates – Admin' },
      { path: 'sandes-templates', redirectTo: 'sandes-template', pathMatch: 'full' },
      { path: 'sandas-template', redirectTo: 'sandes-template', pathMatch: 'full' },
      { path: 'sandas-templates', redirectTo: 'sandes-template', pathMatch: 'full' },
      { path: 'media-category', component: MediaCategoriesListComponent, title: 'Media Categories – Admin' },
      { path: 'media-categories', redirectTo: 'media-category', pathMatch: 'full' },
      { path: 'media-catagory', redirectTo: 'media-category', pathMatch: 'full' },
      { path: 'media-catagories', redirectTo: 'media-category', pathMatch: 'full' },
      { path: 'category', component: NoticeboardCategoriesListComponent, title: 'Notice Board Categories – Admin' },
      { path: 'categories', redirectTo: 'category', pathMatch: 'full' },
      { path: 'noticeboard-category', redirectTo: 'category', pathMatch: 'full' },
      { path: 'noticeboard-categories', redirectTo: 'category', pathMatch: 'full' },
      { path: 'notice-board-category', redirectTo: 'category', pathMatch: 'full' },
      { path: 'notice-board-categories', redirectTo: 'category', pathMatch: 'full' },
      { path: 'noticeboard-catagory', redirectTo: 'category', pathMatch: 'full' },
      { path: 'noticeboard-catagories', redirectTo: 'category', pathMatch: 'full' },
      { path: 'translation', component: TranslationsListComponent, title: 'Translations – Admin' },
      { path: 'client_query', component: ClientQueriesListComponent, title: 'Client Queries – Admin' },
      { path: 'client-query', redirectTo: 'client_query', pathMatch: 'full' },
      { path: 'client-queries', redirectTo: 'client_query', pathMatch: 'full' },
      { path: 'client_queries', redirectTo: 'client_query', pathMatch: 'full' },

      { path: 'setting', component: SettingsComponent, title: 'Settings – Admin' },




    ],
    canActivate: [AuthGuard],
    data: {
      roles: ['admin']
    }
  }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ],
  exports: [
    RouterModule
  ]
})
export class AdminRoutingModule { }