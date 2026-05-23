import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import { AuthInput } from './dto/auth.input';
import { LoginResponse } from './dto/login.response';
import { User } from '../user/user.model';

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => User)
  async register(@Args('input') authInput: AuthInput) {
    return this.authService.register(authInput);
  }

  @Mutation(() => LoginResponse)
  async login(@Args('input') authInput: AuthInput) {
    return this.authService.login(authInput);
  }

  @Query(() => User)
  async validateToken(@Args('token') token: string) {
    return this.authService.validateToken(token);
  }
}
