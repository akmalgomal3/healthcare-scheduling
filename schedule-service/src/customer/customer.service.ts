import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerInput } from './dto/create-customer.input';
import { UpdateCustomerInput } from './dto/update-customer.input';

@Injectable()
export class CustomerService {
  constructor(private prisma: PrismaService) {}

  async create(createCustomerInput: CreateCustomerInput) {
    return this.prisma.customer.create({ data: createCustomerInput });
  }

  async update(id: string, updateCustomerInput: UpdateCustomerInput) {
    return this.prisma.customer.update({
      where: { id },
      data: updateCustomerInput,
    });
  }

  async findAll(skip?: number, take?: number) {
    return this.prisma.customer.findMany({ skip, take });
  }

  async findOne(id: string) {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  async remove(id: string) {
    return this.prisma.customer.delete({ where: { id } });
  }
}
