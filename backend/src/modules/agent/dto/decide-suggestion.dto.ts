import { IsEnum } from 'class-validator';

export enum SuggestionDecision {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
}

export class DecideSuggestionDto {
  @IsEnum(SuggestionDecision)
  decision!: SuggestionDecision;
}
