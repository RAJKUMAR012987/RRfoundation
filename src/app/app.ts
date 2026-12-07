import { isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  Component,
  inject,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { SupabaseService } from './core/supabase.service';

@Component({
  selector: 'app-root',
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App implements OnDestroy {
  readonly menuOpen = signal(false);
  readonly donationDetailsOpen = signal(false);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly supabase = inject(SupabaseService);
  readonly aboutPage = this.supabase.aboutPage;
  private popupTimer?: ReturnType<typeof setTimeout>;
  private readonly routeSubscription: Subscription;

  constructor(
    private readonly ngZone: NgZone,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly router: Router,
  ) {
    this.routeSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateDonationPopup(event.urlAfterRedirects);
        this.scrollToTop();
      });

    afterNextRender(() => {
      this.updateDonationPopup(this.router.url);
      void this.refreshAboutPage();
    });
  }

  ngOnDestroy(): void {
    this.clearPopupTimer();
    this.routeSubscription.unsubscribe();
  }

  toggleNavigation(): void {
    this.menuOpen.update((isOpen) => !isOpen);
  }

  closeNavigation(): void {
    this.menuOpen.set(false);
  }

  openDonationDetails(): void {
    this.donationDetailsOpen.set(true);
  }

  closeDonationDetails(): void {
    this.donationDetailsOpen.set(false);
  }

  navigateToDonations(event: MouseEvent): void {
    event.preventDefault();
    void this.router.navigateByUrl('/donate');
    this.closeDonationDetails();
  }

  private updateDonationPopup(url: string): void {
    this.clearPopupTimer();
    if (!this.isHomePageUrl(url)) {
      this.donationDetailsOpen.set(false);
      return;
    }

    this.popupTimer = setTimeout(
      () =>
        this.ngZone.run(() => {
          if (this.isHomePageUrl(this.router.url)) {
            this.openDonationDetails();
            this.changeDetector.detectChanges();
          }
        }),
      10_000,
    );
  }

  private isHomePageUrl(url: string): boolean {
    const path = url.split(/[?#]/, 1)[0];
    return path === '/' || path === '/home';
  }

  private async refreshAboutPage(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !this.supabase.isConfigured) return;

    try {
      this.supabase.aboutPage.set(await this.supabase.getAboutPage());
    } catch (error) {
      console.error('Unable to load organization details from Supabase.', error);
    }
  }

  private scrollToTop(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }

  private clearPopupTimer(): void {
    if (this.popupTimer !== undefined) {
      clearTimeout(this.popupTimer);
      this.popupTimer = undefined;
    }
  }
}
