import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadGatewayException,
} from '@nestjs/common'
import * as QRCode        from 'qrcode'
import { PrismaService }  from '../prisma/prisma.service'
import { CreateTenantDto, UpdateTenantDto } from './dto/create-tenant.dto'

export interface SetupAdminPayload {
  name:       string
  email:      string
  password:   string
  phone?:     string
  cityName?:  string
  cityState?: string
}

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Criação ────────────────────────────────────────────────────────────────

  async create(dto: CreateTenantDto) {
    const exists = await this.prisma.tenant.findUnique({ where: { code: dto.code } })
    if (exists) throw new ConflictException(`Tenant '${dto.code}' já existe`)

    return this.prisma.tenant.create({
      data: {
        code:          dto.code.toUpperCase(),
        name:          dto.name,
        state:         dto.state.toUpperCase(),
        apiUrl:        dto.apiUrl,
        adminUrl:      dto.adminUrl,
        contactEmail:  dto.contactEmail,
        minAppVersion: dto.minAppVersion ?? '1.0.0',
        features:      dto.features      ?? [],
        notes:         dto.notes,
      },
    })
  }

  // ── Listagem ───────────────────────────────────────────────────────────────

  findAll() {
    return this.prisma.tenant.findMany({
      orderBy: { name: 'asc' },
    })
  }

  // ── Busca individual ───────────────────────────────────────────────────────

  async findByCode(code: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { code: code.toUpperCase() },
    })
    if (!tenant) throw new NotFoundException(`Tenant '${code}' não encontrado`)
    return tenant
  }

  // ── Atualização ────────────────────────────────────────────────────────────

  async update(code: string, dto: UpdateTenantDto) {
    await this.findByCode(code)
    return this.prisma.tenant.update({
      where: { code: code.toUpperCase() },
      data:  dto,
    })
  }

  // ── Desativação ────────────────────────────────────────────────────────────

  async deactivate(code: string) {
    await this.findByCode(code)
    return this.prisma.tenant.update({
      where: { code: code.toUpperCase() },
      data:  { isActive: false },
    })
  }

  // ── Health ping do tenant ─────────────────────────────────────────────────
  // Chamado internamente pelo pipeline para registrar que o tenant está online.

  async ping(code: string) {
    await this.prisma.tenant.update({
      where: { code: code.toUpperCase() },
      data:  { lastSeenAt: new Date() },
    })
  }

  // ── Geração de QR Code ────────────────────────────────────────────────────
  // Retorna um Buffer PNG com o QR code do deep link de onboarding.
  // O app escaneia este QR → extrai o código do tenant → chama GET /v1/tenants/:code
  // → obtém a apiUrl e se configura automaticamente.
  //
  // Deep link: mulhermaisgura://config?tenant=SP
  // Universal link: https://app.mulhermaisgura.gov.br/config?tenant=SP

  async generateQrCode(code: string): Promise<Buffer> {
    const tenant = await this.findByCode(code)

    const deepLink = `mulhermaisgura://config?tenant=${tenant.code}`

    const buffer = await QRCode.toBuffer(deepLink, {
      type:          'png',
      width:         400,
      margin:        2,
      color:         { dark: '#1a1a2e', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    })

    return buffer
  }

  // ── Discovery response (público, retornado ao app) ────────────────────────
  // Subset seguro sem dados internos (notes, contactEmail, etc.)

  async discover(code: string) {
    const tenant = await this.findByCode(code)

    if (!tenant.isActive) {
      throw new NotFoundException(`Tenant '${code}' não está ativo`)
    }

    return {
      code:           tenant.code,
      name:           tenant.name,
      state:          tenant.state,
      apiUrl:         tenant.apiUrl,
      minAppVersion:  tenant.minAppVersion,
      features:       tenant.features,
    }
  }

  // ── Criação do primeiro admin da cidade ───────────────────────────────────
  // Faz proxy para POST {apiUrl}/v1/admins/setup no backend da cidade.
  // O endpoint do gateway só aceita a chamada se não houver admins ainda.

  async setupCityAdmin(code: string, payload: SetupAdminPayload) {
    const tenant = await this.findByCode(code)

    const url = `${tenant.apiUrl}/v1/admins/setup`

    let response: Response
    try {
      response = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...payload,
          cityName:  payload.cityName  ?? tenant.name,
          cityState: payload.cityState ?? tenant.state,
        }),
        signal:  AbortSignal.timeout(10_000),
      })
    } catch (err: any) {
      throw new BadGatewayException(
        `Não foi possível conectar ao servidor de ${tenant.name}. Verifique se está online.`,
      )
    }

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new BadGatewayException(
        data?.message ?? `Erro ${response.status} ao criar admin em ${tenant.name}`,
      )
    }

    return data
  }
}
