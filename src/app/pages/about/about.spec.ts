import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { DEFAULT_ABOUT_PAGE, SupabaseService } from '../../core/supabase.service';
import { About } from './about';

describe('About', () => {
  let component: About;
  let fixture: ComponentFixture<About>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [About],
      providers: [
        provideRouter([]),
        {
          provide: SupabaseService,
          useValue: { isConfigured: false, aboutPage: signal(DEFAULT_ABOUT_PAGE) },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(About);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the organization details and both story photos', () => {
    const page = fixture.nativeElement as HTMLElement;

    expect(page.textContent).toContain('AACTR7687Q');
    expect(page.textContent).toContain('748');
    expect(page.textContent).toContain('rk.prince87@gmail.com');
    expect(page.textContent).toContain('8765824343');
    expect(page.textContent).toContain('Raj Kumar Gupta');
    expect(page.textContent).toContain('2026');
    expect(page.textContent).toContain('New Delhi, India');
    expect(page.querySelectorAll('.ab-story__photos img')).toHaveLength(2);
    expect(page.querySelector('.ab-story__photos img[alt*="personal details redacted"]')).not.toBeNull();
  });
});
