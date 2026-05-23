import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { AuthInput } from './dto/auth.input';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async register(authInput: AuthInput) {
    const existingUser = await this.userService.findOneByEmail(authInput.email);
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(authInput.password, 10);
    const user = await this.userService.create({
      email: authInput.email,
      password: hashedPassword,
    });

    return user;
  }

  async login(authInput: AuthInput) {
    const user = await this.userService.findOneByEmail(authInput.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      authInput.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwtService.sign(payload),
      user,
    };
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify<{ sub: string; email: string }>(
        token,
      );
      const user = await this.userService.findOneById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return user;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
