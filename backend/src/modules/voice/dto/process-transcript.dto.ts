import { IsOptional, IsString, MinLength } from 'class-validator';

export class ProcessTranscriptDto {
  @IsString()
  @MinLength(1)
  transcript!: string;

  @IsOptional()
  @IsString()
  language?: string;
}
