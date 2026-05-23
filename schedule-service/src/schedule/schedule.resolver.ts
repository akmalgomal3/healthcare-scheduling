import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { ScheduleService } from './schedule.service';
import { Schedule } from './schedule.model';
import { CreateScheduleInput } from './dto/create-schedule.input';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

@Resolver(() => Schedule)
@UseGuards(AuthGuard)
export class ScheduleResolver {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Mutation(() => Schedule, {
    description:
      'Membuat janji temu antara pasien dan dokter. (Mendukung A/B Testing)',
  })
  createSchedule(
    @Args('input') createScheduleInput: CreateScheduleInput,
    @Args('version', {
      type: () => String,
      defaultValue: 'A',
      description: 'Versi logika: A (Strict), B (Permissive)',
    })
    version: 'A' | 'B',
  ) {
    return this.scheduleService.create(createScheduleInput, version);
  }

  @Query(() => [Schedule], {
    name: 'schedules',
    description:
      'Mengambil daftar jadwal. Bisa difilter berdasarkan customerId atau doctorId.',
  })
  findAll(
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
    @Args('customerId', { type: () => String, nullable: true })
    customerId?: string,
    @Args('doctorId', { type: () => String, nullable: true }) doctorId?: string,
  ) {
    return this.scheduleService.findAll(skip, take, customerId, doctorId);
  }

  @Query(() => Schedule, { name: 'schedule' })
  findOne(@Args('id', { type: () => String }) id: string) {
    return this.scheduleService.findOne(id);
  }

  @Mutation(() => Schedule)
  removeSchedule(@Args('id', { type: () => String }) id: string) {
    return this.scheduleService.remove(id);
  }
}
