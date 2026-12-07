import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DEFAULT_ABOUT_PAGE, SupabaseService } from '../../core/supabase.service';
import { Donate } from './donate';

describe('Donate', () => {
  let fixture: ComponentFixture<Donate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Donate],
      providers: [
        {
          provide: SupabaseService,
          useValue: {
            isConfigured: false,
            aboutPage: signal(DEFAULT_ABOUT_PAGE),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Donate);
    fixture.detectChanges();
  });

  it('shows only the donation QR code and bank details', () => {
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('.donation-page > section')).toHaveLength(1);
    expect(page.querySelector('h1')?.textContent).toContain('Scan to donate');
    expect(page.querySelector('.donation-card__qr')?.getAttribute('src')).toBe(
      '/rr-trust-donation-qr.jpeg',
    );
    expect(page.querySelector('.donation-details__upi')?.textContent).toContain(
      'pos.5394882@indus',
    );
    expect(page.querySelector('.donation-details')?.textContent).toContain(
      'R R Trust Foundation',
    );
    expect(page.querySelector('.donation-details')?.textContent).toContain('201039181810');
    expect(page.querySelector('.donation-details')?.textContent).toContain('INDB0001621');
    expect(page.querySelector('form, button')).toBeNull();
  });

  it('renders donation details loaded from the database', () => {
    const component = fixture.componentInstance;
    component.donationDetails.set({
      bankName: 'Example Bank',
      accountName: 'Example Foundation',
      accountNumber: '1234567890',
      ifsc: 'EXAM0001234',
      upiId: 'example@bank',
      qrPath: '/custom-donation-qr.jpeg',
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('.donation-card__qr')?.getAttribute('src')).toBe(
      '/custom-donation-qr.jpeg',
    );
    expect(page.querySelector('.donation-details')?.textContent).toContain('Example Bank');
    expect(page.querySelector('.donation-details')?.textContent).toContain('Example Foundation');
    expect(page.querySelector('.donation-details')?.textContent).toContain('1234567890');
    expect(page.querySelector('.donation-details')?.textContent).toContain('EXAM0001234');
    expect(page.querySelector('.donation-details')?.textContent).toContain('example@bank');
  });

  it('shows the Admin-managed founder message and photos', () => {
    const component = fixture.componentInstance;
    component.founders.set({
      message: 'We listen and grow together.',
      name: 'A. Founder',
      photos: [{ path: 'founder.jpg', url: '/founder.jpg' }],
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const founderSection = page.querySelector('.donation-founder');
    expect(founderSection?.textContent).toContain('We listen and grow together.');
    expect(founderSection?.textContent).toContain('A. Founder');
    expect(founderSection?.querySelector('img')?.getAttribute('src')).toBe('/founder.jpg');
    expect(founderSection?.querySelector('img')?.getAttribute('alt')).toBe('Photo of A. Founder');
  });
});
