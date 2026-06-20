import {
  Controller, Get, Post, Put, Delete,
  Param, Body, Res, HttpCode, HttpStatus,
  UseGuards,
} from '@nestjs/common'
import { IsString, IsEmail, IsOptional, MinLength, IsMobilePhone } from 'class-validator'
import { Response }            from 'express'
import { TenantsService }      from './tenants.service'
import { CreateTenantDto, UpdateTenantDto } from './dto/create-tenant.dto'
import { JwtGuard, Public }    from '../auth/jwt.guard'

class SetupAdminDto {
  @IsString()
  name: string

  @IsEmail()
  email: string

  @IsString()
  @MinLength(8)
  password: string

  @IsOptional()
  @IsMobilePhone('pt-BR')
  phone?: string
}

@Controller('tenants')
@UseGuards(JwtGuard)
export class TenantsController {
  constructor(private readonly service: TenantsService) {}

  // ── Públicos — usados pelo app mobile ─────────────────────────────────────

  // GET /v1/tenants/:code — discovery público (app chama isso ao escanear QR)
  @Public()
  @Get(':code/discover')
  discover(@Param('code') code: string) {
    return this.service.discover(code.toUpperCase())
  }

  // ── Protegidos — painel de gerenciamento ──────────────────────────────────

  // GET /v1/tenants
  @Get()
  findAll() {
    return this.service.findAll()
  }

  // GET /v1/tenants/:code
  @Get(':code')
  findOne(@Param('code') code: string) {
    return this.service.findByCode(code.toUpperCase())
  }

  // POST /v1/tenants
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateTenantDto) {
    return this.service.create(dto)
  }

  // PUT /v1/tenants/:code
  @Put(':code')
  update(
    @Param('code') code: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.service.update(code.toUpperCase(), dto)
  }

  // DELETE /v1/tenants/:code  (soft delete — desativa)
  @Delete(':code')
  @HttpCode(HttpStatus.OK)
  deactivate(@Param('code') code: string) {
    return this.service.deactivate(code.toUpperCase())
  }

  // GET /v1/tenants/:code/qrcode — retorna PNG para exibir no painel
  @Get(':code/qrcode')
  async qrcode(
    @Param('code') code: string,
    @Res() res: Response,
  ) {
    const buffer = await this.service.generateQrCode(code.toUpperCase())
    res.setHeader('Content-Type', 'image/png')
    res.setHeader('Content-Disposition', `inline; filename="${code}-qrcode.png"`)
    res.send(buffer)
  }

  // POST /v1/tenants/:code/ping — tenant registra que está online
  @Public()
  @Post(':code/ping')
  @HttpCode(HttpStatus.NO_CONTENT)
  ping(@Param('code') code: string) {
    return this.service.ping(code.toUpperCase())
  }

  // POST /v1/tenants/:code/setup-admin
  // Cria o primeiro SUPER_ADMIN da cidade via proxy para o backend dela.
  // Protegido — só o painel de onboarding central pode chamar.
  @Post(':code/setup-admin')
  @HttpCode(HttpStatus.CREATED)
  setupAdmin(
    @Param('code') code: string,
    @Body() dto: SetupAdminDto,
  ) {
    return this.service.setupCityAdmin(code.toUpperCase(), dto)
  }
}
