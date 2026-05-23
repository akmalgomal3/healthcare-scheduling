import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDoctorInput } from './dto/create-doctor.input';
import { UpdateDoctorInput } from './dto/update-doctor.input';

@Injectable()
export class DoctorService {
  constructor(private prisma: PrismaService) {}

  async create(createDoctorInput: CreateDoctorInput) {
    return this.prisma.doctor.create({ data: createDoctorInput });
  }

  async update(id: string, updateDoctorInput: UpdateDoctorInput) {
    return this.prisma.doctor.update({
      where: { id },
      data: updateDoctorInput,
    });
  }

  async findAll(skip?: number, take?: number) {
    return this.prisma.doctor.findMany({ skip, take });
  }

  async findOne(id: string) {
    return this.prisma.doctor.findUnique({ where: { id } });
  }

  async remove(id: string) {
    return this.prisma.doctor.delete({ where: { id } });
  }
}
