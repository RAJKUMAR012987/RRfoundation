import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { DEFAULT_ABOUT_PAGE, SupabaseService } from '../../core/supabase.service';
import { Contact } from './contact';

function acceptedResponse(): Response {
  return new Response(JSON.stringify({ sent: true }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Contact', () => {
  let component: Contact;
  let fixture: ComponentFixture<Contact>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [
        provideRouter([]),
        {
          provide: SupabaseService,
          useValue: { isConfigured: false, aboutPage: signal(DEFAULT_ABOUT_PAGE) },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Contact);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires a valid email and validates an optional Indian phone number', () => {
    component.name = 'Ravi Kumar';
    component.email = 'not-an-email';
    component.message = 'Hello';
    expect(component.isContactFormValid).toBe(false);

    component.email = 'ravi@example.com';
    component.phone = '987654321';
    expect(component.isContactFormValid).toBe(false);

    component.phone = '9876543210';
    expect(component.isContactFormValid).toBe(true);
  });

  it('keeps only the first ten digits in the phone field', () => {
    component.updatePhone('+91 98765a43210');
    expect(component.phone).toBe('9876543210');
  });

  it('sends contact details to the server and reports success only after delivery', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(acceptedResponse());
    component.name = 'Ravi Kumar';
    component.email = 'ravi@example.com';
    component.phone = '9876543210';
    component.subject = 'volunteer';
    component.message = 'I would like to volunteer.';

    await component.submitContact();

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/contact',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          type: 'contact',
          name: 'Ravi Kumar',
          email: 'ravi@example.com',
          phone: '9876543210',
          subject: 'volunteer',
          message: 'I would like to volunteer.',
        }),
      }),
    );
    expect(component.formState()).toBe('success');
  });

  it('sends newsletter subscriptions to the server', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(acceptedResponse());
    component.subscribeEmail = 'reader@example.com';

    await component.subscribe();

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/contact',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ type: 'subscribe', email: 'reader@example.com' }),
      }),
    );
    expect(component.subState()).toBe('success');
  });

  it('does not show success when the server rejects a contact submission', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 503 }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    component.name = 'Ravi Kumar';
    component.email = 'ravi@example.com';
    component.message = 'Hello';

    await component.submitContact();

    expect(component.formState()).toBe('error');
  });

  it('does not treat a development-server HTML fallback as a successful submission', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html></html>', { status: 200 }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    component.name = 'Ravi Kumar';
    component.email = 'ravi@example.com';
    component.message = 'Hello';

    await component.submitContact();

    expect(component.formState()).toBe('error');
  });
});
