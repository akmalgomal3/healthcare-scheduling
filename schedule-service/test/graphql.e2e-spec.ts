import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/auth/auth.service';
import { getQueueToken } from '@nestjs/bull';

describe('GraphQL (e2e)', () => {
  let app: INestApplication;

  const mockPrismaService = {
    customer: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: '1', name: 'John Doe', email: 'john@test.com' },
        ]),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    doctor: {
      findMany: jest.fn().mockResolvedValue([{ id: '1', name: 'Dr. Smith' }]),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    schedule: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockAuthService = {
    validateToken: jest
      .fn()
      .mockResolvedValue({ id: 'u1', email: 'admin@test.com' }),
  };

  const mockQueue = {
    add: jest.fn().mockResolvedValue({}),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(AuthService)
      .useValue(mockAuthService)
      .overrideProvider(getQueueToken('notification'))
      .useValue(mockQueue)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should get customers (Query)', () => {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', 'Bearer valid-token')
      .send({
        query: '{ customers { id name email } }',
      })
      .expect(200)
      .expect((res: request.Response) => {
        const body = res.body as { data: { customers: { name: string }[] } };
        expect(body.data.customers).toHaveLength(1);
        expect(body.data.customers[0].name).toBe('John Doe');
      });
  });

  it('should create a customer (Mutation)', () => {
    const input = { name: 'Jane Doe', email: 'jane@test.com' };
    mockPrismaService.customer.create.mockResolvedValue({ id: '2', ...input });

    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', 'Bearer valid-token')
      .send({
        query: `
          mutation CreateCustomer($input: CreateCustomerInput!) {
            createCustomer(input: $input) {
              id
              name
            }
          }
        `,
        variables: { input },
      })
      .expect(200)
      .expect((res: request.Response) => {
        const body = res.body as { data: { createCustomer: { name: string } } };
        expect(body.data.createCustomer.name).toBe('Jane Doe');
      });
  });

  it('should return 401 if token is missing', () => {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: '{ customers { id } }',
      })
      .expect(200) // GraphQL usually returns 200 even with errors
      .expect((res: request.Response) => {
        const body = res.body as { errors: { message: string }[] };
        expect(body.errors[0].message).toBe('Authorization header missing');
      });
  });
});
