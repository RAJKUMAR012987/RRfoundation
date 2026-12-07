import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/supabase.service';
import {
  isValidEmailAddress,
  isValidIndianPhoneNumber,
  normalizeIndianPhoneDigits,
} from '../../core/form-validation';

type ContactNotification =
  | {
      type: 'contact';
      name: string;
      email: string;
      phone: string;
      subject: string;
      message: string;
    }
  | { type: 'subscribe'; email: string };

@Component({
  selector: 'app-contact',
  imports: [NgOptimizedImage, RouterLink, FormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contact {
  private readonly supabase = inject(SupabaseService);
  readonly aboutPage = this.supabase.aboutPage;

  /* ── Contact form ── */
  name = '';
  email = '';
  phone = '';
  subject = 'general';
  message = '';

  readonly formState = signal<'idle' | 'submitting' | 'success' | 'error'>('idle');

  private async sendNotification(payload: ContactNotification): Promise<void> {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Contact notification request failed with status ${response.status}.`);
    }

    const result: unknown = await response.json();
    if (
      typeof result !== 'object' ||
      result === null ||
      !('sent' in result) ||
      result.sent !== true
    ) {
      throw new Error('The server did not confirm delivery of the contact notification.');
    }
  }

  isValidEmailAddress(email: string): boolean {
    return isValidEmailAddress(email);
  }

  isValidIndianPhoneNumber(phone: string): boolean {
    return isValidIndianPhoneNumber(phone);
  }

  updatePhone(value: string): void {
    this.phone = normalizeIndianPhoneDigits(value);
  }

  get isContactFormValid(): boolean {
    return (
      Boolean(this.name.trim()) &&
      isValidEmailAddress(this.email) &&
      Boolean(this.message.trim()) &&
      (!this.phone || isValidIndianPhoneNumber(this.phone))
    );
  }

  get isSubscribeEmailValid(): boolean {
    return isValidEmailAddress(this.subscribeEmail);
  }

  async submitContact(): Promise<void> {
    if (!this.isContactFormValid || this.formState() === 'submitting') return;
    this.formState.set('submitting');
    try {
      await this.sendNotification({
        type: 'contact',
        name: this.name.trim(),
        email: this.email.trim(),
        phone: this.phone.trim(),
        subject: this.subject,
        message: this.message.trim(),
      });
      this.formState.set('success');
    } catch (error) {
      console.error('Contact message submission failed.', error);
      this.formState.set('error');
    }
  }

  resetForm(): void {
    this.name = '';
    this.email = '';
    this.phone = '';
    this.subject = 'general';
    this.message = '';
    this.formState.set('idle');
  }

  /* ── Newsletter subscribe ── */
  subscribeEmail = '';
  readonly subState = signal<'idle' | 'submitting' | 'success' | 'error'>('idle');

  async subscribe(): Promise<void> {
    if (!this.isSubscribeEmailValid || this.subState() === 'submitting') return;
    this.subState.set('submitting');
    try {
      await this.sendNotification({
        type: 'subscribe',
        email: this.subscribeEmail.trim(),
      });
      this.subState.set('success');
    } catch (error) {
      console.error('Newsletter subscription submission failed.', error);
      this.subState.set('error');
    }
  }
}
