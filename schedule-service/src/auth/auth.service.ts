import { Injectable, UnauthorizedException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class AuthService {
  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
  ) {}

  async validateToken(token: string): Promise<{ id: string; email: string }> {
    const authServiceUrl = this.configService.get<string>(
      'AUTH_SERVICE_URL',
      'http://localhost:3001/graphql',
    );

    const query = `
      query ValidateToken($token: String!) {
        validateToken(token: $token) {
          id
          email
        }
      }
    `;

    let retries = 3;

    while (retries > 0) {
      try {
        const response = await firstValueFrom(
          this.httpService.post<{
            data: { validateToken: { id: string; email: string } };
            errors?: any[];
          }>(authServiceUrl, {
            query,
            variables: { token },
          }),
        );

        if (response.data.errors) {
          throw new UnauthorizedException('Invalid token');
        }

        return response.data.data.validateToken;
      } catch (e) {
        if (e instanceof UnauthorizedException) {
          throw e;
        }
        retries--;
        if (retries > 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, (3 - retries) * 1000),
          );
        }
      }
    }

    throw new UnauthorizedException('Auth service unavailable');
  }
}
