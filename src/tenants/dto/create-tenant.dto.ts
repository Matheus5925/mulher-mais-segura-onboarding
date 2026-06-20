import {
  IsString, IsUrl, IsEmail, IsOptional, IsBoolean,
  IsArray, Matches, MaxLength, MinLength,
} from 'class-validator'

// require_tld: false → aceita localhost e IPs (dev/staging sem domínio)
// require_protocol: true → exige http:// ou https://
const URL_OPTS = { require_tld: false, require_protocol: true }

export class CreateTenantDto {
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[A-Z0-9_]+$/, { message: 'Código deve conter apenas letras maiúsculas, números e underscore' })
  code: string  // Ex: SP, RJ, CURITIBA, BELO_HORIZONTE

  @IsString()
  name: string  // Ex: "São Paulo"

  @IsString()
  @MaxLength(2)
  state: string  // UF: SP, RJ, PR

  @IsUrl(URL_OPTS)
  apiUrl: string  // https://api.sp.mulhermaisgura.gov.br ou http://localhost:3001

  @IsOptional()
  @IsUrl(URL_OPTS)
  adminUrl?: string

  @IsOptional()
  @IsEmail()
  contactEmail?: string

  @IsOptional()
  @IsString()
  minAppVersion?: string

  @IsOptional()
  @IsArray()
  features?: string[]

  @IsOptional()
  @IsString()
  notes?: string
}

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(2)
  state?: string

  @IsOptional()
  @IsUrl(URL_OPTS)
  apiUrl?: string

  @IsOptional()
  @IsUrl(URL_OPTS)
  adminUrl?: string

  @IsOptional()
  @IsBoolean()
  isActive?: boolean

  @IsOptional()
  @IsEmail()
  contactEmail?: string

  @IsOptional()
  @IsString()
  minAppVersion?: string

  @IsOptional()
  @IsArray()
  features?: string[]

  @IsOptional()
  @IsString()
  notes?: string
}
