import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AuthModule } from '../src/auth/auth.module';
import { UserService } from '../src/user/user.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';

describe('GraphQL Auth (e2e)', () => {
  let app: INestApplication;

  const mockUserService = {
    findOneByEmail: jest.fn(),
    create: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        AuthModule,
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
        }),
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(UserService)
      .useValue(mockUserService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should register a user', () => {
    const input = { email: 'new@test.com', password: 'password123' };
    mockUserService.findOneByEmail.mockResolvedValue(null);
    mockUserService.create.mockResolvedValue({
      id: '1',
      email: 'new@test.com',
    });

    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `
          mutation Register($input: AuthInput!) {
            register(input: $input) {
              id
              email
            }
          }
        `,
        variables: { input },
      })
      .expect(200)
      .expect((res: request.Response) => {
        const body = res.body as { data: { register: { email: string } } };
        expect(body.data.register.email).toBe('new@test.com');
      });
  });

  it('should return error if registering existing email', () => {
    const input = { email: 'existing@test.com', password: 'password123' };
    mockUserService.findOneByEmail.mockResolvedValue({
      id: '1',
      email: 'existing@test.com',
    });

    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `
          mutation Register($input: AuthInput!) {
            register(input: $input) {
              id
            }
          }
        `,
        variables: { input },
      })
      .expect(200)
      .expect((res: request.Response) => {
        const body = res.body as { errors: { message: string }[] };
        expect(body.errors[0].message).toBe('Email already exists');
      });
  });
});
