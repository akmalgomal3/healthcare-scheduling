import { Test, TestingModule } from '@nestjs/testing';
import { ScheduleService } from './schedule.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bull';

describe('ScheduleService', () => {
  let service: ScheduleService;

  const mockPrismaService = {
    customer: {
      findUnique: jest.fn(),
    },
    doctor: {
      findUnique: jest.fn(),
    },
    schedule: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const mockQueue = {
    add: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduleService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: getQueueToken('notification'), useValue: mockQueue },
      ],
    }).compile();

    service = module.get<ScheduleService>(ScheduleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const input = {
      objective: 'Checkup',
      customerId: 'c1',
      doctorId: 'd1',
      scheduledAt: new Date('2026-06-01T10:00:00Z'),
    };

    it('should throw NotFoundException if customer not found', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null);
      await expect(service.create(input)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if doctor not found', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({ id: 'c1' });
      mockPrismaService.doctor.findUnique.mockResolvedValue(null);
      await expect(service.create(input)).rejects.toThrow(NotFoundException);
    });

    describe('A/B Testing', () => {
      it('Version A: should throw ConflictException if schedule clashes', async () => {
        mockPrismaService.customer.findUnique.mockResolvedValue({ id: 'c1' });
        mockPrismaService.doctor.findUnique.mockResolvedValue({ id: 'd1' });
        mockPrismaService.schedule.findUnique.mockResolvedValue({ id: 's1' });

        await expect(service.create(input, 'A')).rejects.toThrow(
          ConflictException,
        );
        await expect(service.create(input, 'A')).rejects.toThrow(
          /Version A: Strict/,
        );
      });

      it('Version B: should allow overlap but log warning', async () => {
        mockPrismaService.customer.findUnique.mockResolvedValue({
          id: 'c1',
          email: 'c@t.com',
          name: 'C',
        });
        mockPrismaService.doctor.findUnique.mockResolvedValue({
          id: 'd1',
          name: 'D',
        });
        mockPrismaService.schedule.findUnique.mockResolvedValue({ id: 's1' });
        mockPrismaService.schedule.create.mockResolvedValue({
          id: 'snew',
          ...input,
        });

        const spy = jest.spyOn(console, 'warn').mockImplementation();
        const result = await service.create(input, 'B');

        expect(result.id).toBe('snew');
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining('[A/B Test Version B]'),
        );
        spy.mockRestore();
      });
    });

    it('should create schedule if valid and call notification queue', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        id: 'c1',
        email: 'c@t.com',
        name: 'C',
      });
      mockPrismaService.doctor.findUnique.mockResolvedValue({
        id: 'd1',
        name: 'D',
      });
      mockPrismaService.schedule.findUnique.mockResolvedValue(null);
      mockPrismaService.schedule.create.mockResolvedValue({
        id: 'snew',
        ...input,
      });

      const result = await service.create(input);
      expect(result.id).toBe('snew');
      expect(mockQueue.add).toHaveBeenCalled();
    });
  });
});
