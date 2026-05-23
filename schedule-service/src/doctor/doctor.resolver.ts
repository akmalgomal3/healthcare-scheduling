import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { DoctorService } from './doctor.service';
import { Doctor } from './doctor.model';
import { CreateDoctorInput } from './dto/create-doctor.input';
import { UpdateDoctorInput } from './dto/update-doctor.input';
import { UseGuards, Inject } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import * as cacheManager from 'cache-manager';

@Resolver(() => Doctor)
@UseGuards(AuthGuard)
export class DoctorResolver {
  constructor(
    private readonly doctorService: DoctorService,
    @Inject(CACHE_MANAGER) private cacheManager: cacheManager.Cache,
  ) {}

  @Mutation(() => Doctor, {
    description: 'Menambahkan data dokter baru ke sistem.',
  })
  async createDoctor(@Args('input') createDoctorInput: CreateDoctorInput) {
    const doctor = await this.doctorService.create(createDoctorInput);
    await this.cacheManager.del('doctors_list');
    return doctor;
  }

  @Query(() => [Doctor], {
    name: 'doctors',
    description: 'Mengambil daftar seluruh dokter. (Optimasi via Redis Cache)',
  })
  async findAll(
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ) {
    if (!skip && !take) {
      const cached = await this.cacheManager.get<Doctor[]>('doctors_list');
      if (cached) return cached;
    }

    const doctors = await this.doctorService.findAll(skip, take);

    if (!skip && !take) {
      await this.cacheManager.set('doctors_list', doctors);
    }

    return doctors;
  }

  @Query(() => Doctor, { name: 'doctor' })
  findOne(@Args('id', { type: () => String }) id: string) {
    return this.doctorService.findOne(id);
  }

  @Mutation(() => Doctor)
  updateDoctor(
    @Args('id') id: string,
    @Args('input') updateDoctorInput: UpdateDoctorInput,
  ) {
    return this.doctorService.update(id, updateDoctorInput);
  }

  @Mutation(() => Doctor)
  removeDoctor(@Args('id', { type: () => String }) id: string) {
    return this.doctorService.remove(id);
  }
}
