import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleInput } from './dto/create-schedule.input';
import { InjectQueue } from '@nestjs/bull';
import * as Bull from 'bull';

@Injectable()
export class ScheduleService {
  private readonly logger = new Logger(ScheduleService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('notification') private readonly notificationQueue: Bull.Queue,
  ) {}

  async create(
    createScheduleInput: CreateScheduleInput,
    abTestVersion: 'A' | 'B' = 'A',
  ) {
    const { customerId, doctorId, scheduledAt } = createScheduleInput;

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const doctor = await this.prisma.doctor.findUnique({
      where: { id: doctorId },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const existingSchedule = await this.prisma.schedule.findUnique({
      where: {
        doctorId_scheduledAt: {
          doctorId,
          scheduledAt,
        },
      },
    });

    if (existingSchedule) {
      if (abTestVersion === 'A') {
        throw new ConflictException(
          'Doctor is already scheduled at this time (Version A: Strict)',
        );
      } else {
        // Version B: Allow overlap but log it (or handle differently)
        this.logger.warn(
          `[A/B Test Version B] Allowing overlap for doctor ${doctorId} at ${scheduledAt.toISOString()}`,
        );
      }
    }

    const schedule = await this.prisma.schedule.create({
      data: createScheduleInput,
      include: { customer: true, doctor: true },
    });

    await this.notificationQueue.add('sendEmail', {
      to: customer.email,
      subject: 'Schedule Created',
      text: `Hello ${
        customer.name
      }, your schedule with ${doctor.name} at ${scheduledAt.toISOString()} has been created. (Test Version: ${abTestVersion})`,
    });

    return schedule;
  }

  async findAll(
    skip?: number,
    take?: number,
    customerId?: string,
    doctorId?: string,
  ) {
    return this.prisma.schedule.findMany({
      where: {
        customerId,
        doctorId,
      },
      skip,
      take,
      include: { customer: true, doctor: true },
    });
  }

  async findOne(id: string) {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
      include: { customer: true, doctor: true },
    });
    if (!schedule) {
      throw new NotFoundException('Schedule not found');
    }
    return schedule;
  }

  async remove(id: string) {
    const schedule = await this.prisma.schedule.delete({
      where: { id },
      include: { customer: true, doctor: true },
    });

    await this.notificationQueue.add('sendEmail', {
      to: schedule.customer.email,
      subject: 'Schedule Deleted',
      text: `Hello ${
        schedule.customer.name
      }, your schedule with ${schedule.doctor.name} at ${schedule.scheduledAt.toISOString()} has been deleted.`,
    });

    return schedule;
  }
}
