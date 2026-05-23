import { Process, Processor } from '@nestjs/bull';
import * as Bull from 'bull';
import { Logger } from '@nestjs/common';

interface EmailJobData {
  to: string;
  subject: string;
  text: string;
}

@Processor('notification')
export class NotificationProcessor {
  private readonly logger = new Logger(NotificationProcessor.name);

  @Process('sendEmail')
  handleSendEmail(job: Bull.Job<EmailJobData>) {
    this.logger.log(`Sending email to ${job.data.to}...`);
    this.logger.log(`Subject: ${job.data.subject}`);
    this.logger.log(`Body: ${job.data.text}`);
    // Simulate email sending
    return { success: true };
  }
}
