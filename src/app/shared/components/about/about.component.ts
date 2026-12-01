import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';

interface AboutUs {
  page_id: number;
  public_id: string;
  slug: string;
  page_type: string;
  title: string;
  description: string;
  meta_title: string;
  meta_description: string;
  meta_keyword: string;
}

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent implements OnInit {

  aboutUs: AboutUs | null = null;
  isLoading = false;

  private api = inject(ApiService);

  ngOnInit(): void {
    this.loadAboutUs();
  }

  ngOnDestroy(): void {
  }


  loadAboutUs(): void {

    const currentLanguage = localStorage.getItem('user_lang') || 'en';

    this.isLoading = true;

    this.api.get<any>(`/front/home/${currentLanguage}`).subscribe({

      next: (response: any) => {

        console.log('HOME API RESPONSE About:', response?.data?.aboutUs);

        this.aboutUs = response?.data?.aboutUs ?? null;

        console.log('ABOUT US:', this.aboutUs);

        this.isLoading = false;

      },

      error: (error: any) => {

        console.error('ABOUT US API ERROR:', error);

        this.aboutUs = null;
        this.isLoading = false;

      }

    });
  }
}