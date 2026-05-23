import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsUUID, IsDate } from 'class-validator';

@InputType()
export class CreateScheduleInput {
  @Field()
  @IsNotEmpty()
  objective: string;

  @Field()
  @IsUUID()
  customerId: string;

  @Field()
  @IsUUID()
  doctorId: string;

  @Field()
  @IsDate()
  scheduledAt: Date;
}
