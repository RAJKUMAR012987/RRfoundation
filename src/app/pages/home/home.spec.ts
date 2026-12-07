import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { DEFAULT_ABOUT_PAGE, SupabaseService } from '../../core/supabase.service';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        {
          provide: SupabaseService,
          useValue: { isConfigured: false, aboutPage: signal(DEFAULT_ABOUT_PAGE) },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the organization founding year', () => {
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Est. 2026');
  });

  it('shows both supplied team photos beside the published Home video', () => {
    component.homeVideoUrl.set('https://media.example.org/community.mp4');
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const photos = page.querySelectorAll('.hh-hero__photos img');
    const video = page.querySelector<HTMLVideoElement>('.hh-hero__video video');

    expect(photos).toHaveLength(2);
    expect(page.querySelector('.hh-hero__content .hh-hero__photos')).not.toBeNull();
    expect(page.querySelector('.hh-hero__video')?.parentElement).toBe(
      page.querySelector('.hh-hero__body'),
    );
    expect(photos[0].getAttribute('src')).toContain('home-founder-chairman.jpeg');
    expect(photos[1].getAttribute('src')).toContain('home-senior-coordinator.jpeg');
    expect(video?.getAttribute('src')).toBe('https://media.example.org/community.mp4');
    expect(video?.autoplay).toBe(true);
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(true);
  });

  it('starts the Home video muted when media data is ready', () => {
    const video = document.createElement('video');
    const play = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(video, 'play', { value: play });

    component.startHomeVideo(video);

    expect(video.muted).toBe(true);
    expect(play).toHaveBeenCalledOnce();
  });

  it('shows the Admin-managed founder message and up to four photos above Our belief', () => {
    component.founders.set({
      message: 'We listen and grow together.',
      name: 'A. Founder',
      photos: [
        { path: 'founder-1.jpg', url: '/founder-1.jpg' },
        { path: 'founder-2.jpg', url: '/founder-2.jpg' },
        { path: 'founder-3.jpg', url: '/founder-3.jpg' },
        { path: 'founder-4.jpg', url: '/founder-4.jpg' },
      ],
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const founderSection = page.querySelector('.hh-founder');
    const beliefSection = page.querySelector('.hh-mission');
    expect(founderSection).not.toBeNull();
    expect(beliefSection).not.toBeNull();
    expect(founderSection?.textContent).toContain('We listen and grow together.');
    expect(founderSection?.textContent).toContain('A. Founder');
    expect(founderSection?.querySelectorAll('.hh-founder__photos img')).toHaveLength(4);
    if (founderSection && beliefSection) {
      expect(
        founderSection.compareDocumentPosition(beliefSection) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});
