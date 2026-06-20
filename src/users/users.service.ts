import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'

const hash = (pw: string) => bcrypt.hash(pw, 12)

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.adminUser.findMany({
      select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    })
  }

  async create(dto: { name: string; email: string; password: string }) {
    const exists = await this.prisma.adminUser.findUnique({ where: { email: dto.email } })
    if (exists) throw new ConflictException('E-mail já cadastrado')

    return this.prisma.adminUser.create({
      data: { name: dto.name, email: dto.email, passwordHash: await hash(dto.password) },
      select: { id: true, name: true, email: true, isActive: true, createdAt: true },
    })
  }

  async update(id: string, dto: { name?: string; password?: string }) {
    await this.findOrFail(id)
    return this.prisma.adminUser.update({
      where: { id },
      data: {
        ...(dto.name     ? { name: dto.name }                       : {}),
        ...(dto.password ? { passwordHash: await hash(dto.password) } : {}),
      },
      select: { id: true, name: true, email: true, isActive: true, updatedAt: true },
    })
  }

  async remove(id: string) {
    const count = await this.prisma.adminUser.count({ where: { isActive: true } })
    if (count <= 1) throw new ForbiddenException('Não é possível remover o único usuário ativo')

    await this.findOrFail(id)
    await this.prisma.adminUser.update({ where: { id }, data: { isActive: false } })
    return { message: 'Usuário desativado' }
  }

  private async findOrFail(id: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id } })
    if (!user) throw new NotFoundException('Usuário não encontrado')
    return user
  }
}
