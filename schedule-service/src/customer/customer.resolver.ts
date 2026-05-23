import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { CustomerService } from './customer.service';
import { Customer } from './customer.model';
import { CreateCustomerInput } from './dto/create-customer.input';
import { UpdateCustomerInput } from './dto/update-customer.input';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

@Resolver(() => Customer)
@UseGuards(AuthGuard)
export class CustomerResolver {
  constructor(private readonly customerService: CustomerService) {}

  @Mutation(() => Customer, { description: 'Mendaftarkan pasien baru.' })
  createCustomer(@Args('input') createCustomerInput: CreateCustomerInput) {
    return this.customerService.create(createCustomerInput);
  }

  @Query(() => [Customer], {
    name: 'customers',
    description: 'Mengambil daftar seluruh pasien.',
  })
  findAll(
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ) {
    return this.customerService.findAll(skip, take);
  }

  @Query(() => Customer, {
    name: 'customer',
    description: 'Mencari satu pasien berdasarkan ID.',
  })
  findOne(@Args('id', { type: () => String }) id: string) {
    return this.customerService.findOne(id);
  }

  @Mutation(() => Customer)
  updateCustomer(
    @Args('id') id: string,
    @Args('input') updateCustomerInput: UpdateCustomerInput,
  ) {
    return this.customerService.update(id, updateCustomerInput);
  }

  @Mutation(() => Customer)
  removeCustomer(@Args('id', { type: () => String }) id: string) {
    return this.customerService.remove(id);
  }
}
