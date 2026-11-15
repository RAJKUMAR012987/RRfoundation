import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SupabaseService } from '../../core/supabase.service';
import { adminErrorMessage, Admin } from './admin';

describe('Admin', () => {
  let fixture: ComponentFixture<Admin>;
  let supabaseMock: {
    isConfigured: boolean;
    sendAdminPasswordReset: ReturnType<typeof vi.fn>;
    updateAdminPassword: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    supabaseMock = {
      isConfigured: false,
      sendAdminPasswordReset: vi.fn().mockResolvedValue(undefined),
      updateAdminPassword: vi.fn().mockResolvedValue(undefined),
      signOut: vi.fn().mockResolvedValue(undefined),
    };
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideRouter([]),
        { provide: SupabaseService, useValue: supabaseMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('explains setup when Supabase has not been configured', () => {
    expect(fixture.nativeElement.textContent).toContain('Admin dashboard setup required');
  });

  it('sends a reset email to the admin redirect and avoids revealing account existence', async () => {
    const component = fixture.componentInstance;
    component.email = ' admin@example.com ';

    await component.requestPasswordReset();

    expect(supabaseMock.sendAdminPasswordReset).toHaveBeenCalledWith(
      'admin@example.com',
      `${window.location.origin}/admin?reset-password=true`,
    );
    expect(component.notice()).toContain('If an admin account exists');
  });

  it('does not update a password when the confirmation does not match', async () => {
    const component = fixture.componentInstance;
    component.newPassword = 'new-secure-password';
    component.confirmNewPassword = 'different-password';

    await component.updatePassword();

    expect(component.error()).toContain('passwords do not match');
    expect(supabaseMock.updateAdminPassword).not.toHaveBeenCalled();
  });

  it('limits added founder photos to four total', () => {
    const component = fixture.componentInstance;
    component.homeFounders = {
      message: 'A founder message',
      name: 'Founder',
      photos: [
        { path: 'one.jpg', url: '/one.jpg' },
        { path: 'two.jpg', url: '/two.jpg' },
        { path: 'three.jpg', url: '/three.jpg' },
      ],
    };
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', {
      value: [
        new File(['image'], 'fourth.jpg', { type: 'image/jpeg' }),
        new File(['image'], 'fifth.jpg', { type: 'image/jpeg' }),
      ],
    });

    component.chooseFounderPhotos({ target: input } as unknown as Event);

    expect(component.founderFiles()).toHaveLength(0);
    expect(component.error()).toContain('add only 1 more');
  });
});

describe('Admin dashboard error reporting', () => {
  it('extracts Supabase/PostgREST messages and diagnostic codes', () => {
    expect(
      adminErrorMessage({
        message: 'relation "donation_payments" does not exist',
        code: '42P01',
      }),
    ).toBe('relation "donation_payments" does not exist — Code: 42P01');
  });

  it('provides guidance when a failed request has no message', () => {
    expect(adminErrorMessage({})).toContain('Supabase project logs');
  });

  it('explains how to restore the missing Home founder table', () => {
    expect(
      adminErrorMessage({
        code: 'PGRST205',
        message: "Could not find the table 'public.home_founders' in the schema cache",
      }),
    ).toContain('supabase/new_database_setup.sql');
  });
});
