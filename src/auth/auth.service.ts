import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService }  from '@nestjs/jwt'
import * as bcrypt     from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt:    JwtService,
  ) {}

  async login(email: string, password: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { email } })

    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    const valid = admin.passwordHash
      ? await bcrypt.compare(password, admin.passwordHash)
      : false
    if (!valid) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data:  { lastLoginAt: new Date() },
    })

    const token = await this.jwt.signAsync({
      sub:   admin.id,
      email: admin.email,
      name:  admin.name,
    })

    return { accessToken: token, name: admin.name, email: admin.email }
  }

  async verifyToken(token: string) {
    try {
      return await this.jwt.verifyAsync(token, { issuer: 'onboarding-api' })
    } catch {
      throw new UnauthorizedException('Token inválido')
    }
  }
}
