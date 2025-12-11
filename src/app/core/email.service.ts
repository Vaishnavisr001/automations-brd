import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class EmailService {
  sendEmail(to: string, subject: string, body: string): void {
    console.log(`Email sent to ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);
    // In a real implementation, this would integrate with an email service
  }
}