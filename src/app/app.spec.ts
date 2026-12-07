import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { DEFAULT_ABOUT_PAGE, SupabaseService } from './core/supabase.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        {
          provide: SupabaseService,
          useValue: { isConfigured: false, aboutPage: signal(DEFAULT_ABOUT_PAGE) },
        },
      ],
    }).compileComponents();
  });

  it('should render the navigation and load every page route', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('#main-navigation a')).toHaveLength(5);
    expect(compiled.querySelector('.site-header .header-brand .brand-logo')).not.toBeNull();
    const legalDetails = compiled.querySelector('.header-legal-details');
    expect(legalDetails?.querySelector('.header-reg-number')?.textContent).toContain('748');
    expect(legalDetails?.querySelector('.header-pan')).toBeNull();
    expect(compiled.querySelector('.header-brand-block .header-legal-details')).not.toBeNull();
    expect(compiled.querySelector('.header-donate-group .header-pan')?.textContent).toContain('AACTR7687Q');
    const utilityBar = compiled.querySelector<HTMLElement>('.utility-bar');
    expect(utilityBar?.textContent).toContain('rk.16@rrtfound.com');
    expect(utilityBar?.textContent).toContain('+91 8765824343');
    expect(compiled.querySelectorAll('.utility-social__item')).toHaveLength(2);
    expect(compiled.querySelector('.site-header-shell .utility-bar')).not.toBeNull();
    expect(compiled.querySelector('.site-header-shell .site-header')).not.toBeNull();
    expect(compiled.querySelector('.header-pan')?.textContent).toContain('AACTR7687Q');
    expect(compiled.querySelector('.header-reg-number')?.textContent).toContain('748');
    expect(compiled.querySelector('.sf-col--brand .sf-reg-details')).toBeNull();
    expect(utilityBar?.querySelector('a[href^="mailto:"]')).not.toBeNull();
    expect(utilityBar?.querySelector('a[href^="tel:"]')).not.toBeNull();
    expect(utilityBar?.querySelector('.utility-placeholder-note')).toBeNull();
    expect(compiled.querySelector('.site-header .header-cta')?.textContent).toContain('Donate now');
    expect(compiled.querySelector('.site-header .header-cta')?.getAttribute('href')).toBe('/donate');
    expect(compiled.querySelector('.legal-strip')).toBeNull();

    for (const [path, title] of [
      ['home', 'Change grows'],
      ['about', 'Progress belongs'],
      ['services', 'Care that starts'],
      ['gallery', 'Projects shaped'],
      ['contact', 'Good things begin'],
      ['donate', 'Scan to donate'],
    ]) {
      await router.navigateByUrl(`/${path}`);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(compiled.querySelector('main h1')?.textContent).toContain(title);
    }
  }, 15000);

  it('should toggle the responsive navigation menu', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const menuButton = compiled.querySelector<HTMLButtonElement>('.menu-toggle');
    const navigation = compiled.querySelector<HTMLElement>('#main-navigation');

    expect(menuButton).not.toBeNull();
    expect(navigation).not.toBeNull();
    expect(menuButton?.getAttribute('aria-expanded')).toBe('false');

    menuButton?.click();
    fixture.detectChanges();
    expect(menuButton?.getAttribute('aria-expanded')).toBe('true');
    expect(navigation?.classList.contains('is-open')).toBe(true);

    menuButton?.click();
    fixture.detectChanges();
    expect(menuButton?.getAttribute('aria-expanded')).toBe('false');
    expect(navigation?.classList.contains('is-open')).toBe(false);
  });

  it('should scroll to the top after navigating to another page', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();
    scrollTo.mockClear();

    await router.navigateByUrl('/about');
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('should show donation details 10 seconds after entering the home page', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();
    await router.navigateByUrl('/home');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();

    await vi.advanceTimersByTimeAsync(9_999);
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();

    await vi.advanceTimersByTimeAsync(1);
    fixture.detectChanges();

    const dialog = compiled.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('donation-dialog-title');
    expect(dialog?.textContent).toContain('Together, we can build a brighter tomorrow.');
    expect(dialog?.querySelector('.donation-dialog-image img')).not.toBeNull();
    expect(dialog?.querySelector('.dialog-donate')?.textContent).toContain('Donate now');
    expect(dialog?.querySelector('.demo-payment')).toBeNull();

    dialog?.querySelector<HTMLButtonElement>('.dialog-close')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
    vi.useRealTimers();
  });

  it('should navigate to the donate page when the donation popup CTA is clicked', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();

    await router.navigateByUrl('/home');
    const app = fixture.componentInstance;
    app.openDonationDetails();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const donateLink = compiled.querySelector<HTMLAnchorElement>('.dialog-donate');
    donateLink?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toBe('/donate');
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
  });

  it('should not show donation details outside the home page', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();
    await router.navigateByUrl('/admin');

    await vi.advanceTimersByTimeAsync(10_000);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]')).toBeNull();
    vi.useRealTimers();
  });
});
