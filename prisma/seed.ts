import { PrismaClient } from '../generated/prisma'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

async function main() {
  const email = process.env.ADMIN_EMAIL ?? 'admin@mulhermaisgura.gov.br'
  const password = process.env.ADMIN_PASSWORD ?? 'Admin@2025!'

  const existing = await prisma.adminUser.findUnique({ where: { email } })
  if (!existing) {
    await prisma.adminUser.create({
      data: {
        email,
        name:         'Super Admin',
        passwordHash: await hashPassword(password),
        isActive:     true,
      },
    })
    console.log(`Admin criado: ${email}`)
  } else {
    console.log(`Admin já existe: ${email}`)
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
