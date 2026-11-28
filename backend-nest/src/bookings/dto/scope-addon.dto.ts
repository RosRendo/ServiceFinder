import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RequestScopeAddonDto {
  @ApiProperty({ description: 'Cost of spare parts required for the repair', example: 25.0 })
  @IsNumber()
  @Min(0)
  sparePartsCost: number;

  @ApiProperty({ description: 'Additional labor fee for unexpected repair complexity', example: 15.0 })
  @IsNumber()
  @Min(0)
  extraLaborCost: number;

  @ApiProperty({ description: 'Detailed diagnostic description of what was discovered on-site', example: 'Compressor capacitor burnt out, requires replacement.' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ description: 'URL of the photo showing the defective component/damage' })
  @IsString()
  @IsOptional()
  defectPhoto?: string;

  @ApiPropertyOptional({ description: 'Whether parts replacement is mandatory to complete the job', default: true })
  @IsBoolean()
  @IsOptional()
  requiresPartsReplacement?: boolean;
}

export class ApproveScopeAddonDto {
  @ApiProperty({ description: 'Whether the customer approves the extra repair scope and cost', example: true })
  @IsBoolean()
  @IsNotEmpty()
  approved: boolean;

  @ApiPropertyOptional({
    description: 'If rejected, whether customer requests to terminate repair with the standard $10 diagnostic fee',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  terminateWithDiagnosticOnly?: boolean;

  @ApiPropertyOptional({ description: 'Customer response note or rejection reason' })
  @IsString()
  @IsOptional()
  notes?: string;
}
