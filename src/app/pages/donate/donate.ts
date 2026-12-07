import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  DEFAULT_HOME_FOUNDERS,
  HomeFounders,
  SupabaseService,
} from '../../core/supabase.service';

@Component({
  selector: 'app-donate',
  templateUrl: './donate.html',
  styleUrl: './donate.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Donate implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly supabase = inject(SupabaseService);

  readonly founders = signal<HomeFounders>(DEFAULT_HOME_FOUNDERS);
  private foundersChannel?: BroadcastChannel;
  private loadingFounders = false;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId) && typeof BroadcastChannel !== 'undefined') {
      this.foundersChannel = new BroadcastChannel('rrngo-home-founders');
      this.foundersChannel.addEventListener('message', this.onFoundersUpdated);
    }
    void this.refreshFounders();
  }

  ngOnDestroy(): void {
    this.foundersChannel?.removeEventListener('message', this.onFoundersUpdated);
    this.foundersChannel?.close();
  }

  @HostListener('window:focus')
  async onWindowFocus(): Promise<void> {
    await this.refreshFounders();
  }

  @HostListener('document:visibilitychange')
  async onVisibilityChange(): Promise<void> {
    if (isPlatformBrowser(this.platformId) && document.visibilityState === 'visible') {
      await this.refreshFounders();
    }
  }

  private async refreshFounders(): Promise<void> {
    if (
      !isPlatformBrowser(this.platformId) ||
      !this.supabase.isConfigured ||
      this.loadingFounders
    ) {
      return;
    }

    this.loadingFounders = true;
    try {
      this.founders.set(await this.supabase.getHomeFounders());
    } catch (error) {
      if (this.isMissingHomeFoundersTable(error)) {
        console.warn(
          'The Home founder section is not set up in Supabase. Run supabase/new_database_setup.sql to enable it.',
        );
      } else {
        console.error('Unable to load the founder message and photos from Supabase.', error);
      }
    } finally {
      this.loadingFounders = false;
    }
  }

  private isMissingHomeFoundersTable(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    const details = error as Record<string, unknown>;
    return (
      details['code'] === 'PGRST205' &&
      typeof details['message'] === 'string' &&
      details['message'].includes('home_founders')
    );
  }

  private readonly onFoundersUpdated = (event: MessageEvent<HomeFounders>): void => {
    if (this.isHomeFounders(event.data)) {
      this.founders.set(event.data);
    }
  };

  private isHomeFounders(value: unknown): value is HomeFounders {
    if (typeof value !== 'object' || value === null) return false;
    const founders = value as Record<string, unknown>;
    return (
      typeof founders['message'] === 'string' &&
      typeof founders['name'] === 'string' &&
      Array.isArray(founders['photos']) &&
      founders['photos'].every(
        (photo) =>
          typeof photo === 'object' &&
          photo !== null &&
          typeof (photo as Record<string, unknown>)['path'] === 'string' &&
          typeof (photo as Record<string, unknown>)['url'] === 'string',
      )
    );
  }
}
