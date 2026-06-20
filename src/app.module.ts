import { Module }           from '@nestjs/common'
import { ConfigModule }     from '@nestjs/config'
import { ThrottlerModule }  from '@nestjs/throttler'
import { PrismaModule }     from './prisma/prisma.module'
import { AuthModule }       from './auth/auth.module'
import { TenantsModule }    from './tenants/tenants.module'
import { UsersModule }      from './users/users.module'
import { HealthModule }     from './health/health.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      { name: 'short',  ttl: 1000,  limit: 5   },
      { name: 'medium', ttl: 60000, limit: 100 },
    ]),
    PrismaModule,
    AuthModule,
    TenantsModule,
    UsersModule,
    HealthModule,
  ],
})
export class AppModule {}
