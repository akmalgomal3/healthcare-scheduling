import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;

  const mockUserService = {
    findOneByEmail: jest.fn(),
    create: jest.fn(),
    findOneById: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should throw ConflictException if user exists', async () => {
      mockUserService.findOneByEmail.mockResolvedValue({ id: '1' });
      await expect(
        service.register({ email: 'test@test.com', password: 'pass' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create a user if not exists', async () => {
      mockUserService.findOneByEmail.mockResolvedValue(null);
      mockUserService.create.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
      });
      const result = await service.register({
        email: 'test@test.com',
        password: 'password123',
      });
      expect(result).toEqual({ id: '1', email: 'test@test.com' });
      expect(mockUserService.create).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user not found', async () => {
      mockUserService.findOneByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'none@test.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return accessToken if credentials valid', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const user = {
        id: '1',
        email: 'test@test.com',
        password: hashedPassword,
      };
      mockUserService.findOneByEmail.mockResolvedValue(user);
      mockJwtService.sign.mockReturnValue('token');

      const result = await service.login({
        email: 'test@test.com',
        password: 'password123',
      });
      expect(result).toHaveProperty('accessToken');
      expect(result.accessToken).toBe('token');
    });
  });
});
