import { Body, Controller, Delete, Get, Patch, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'settings', version: '1' })
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('export')
  async export(@CurrentUser() user: AuthenticatedUser) {
    return this.settingsService.exportUserData(user.id);
  }

  @Delete('account')
  async deleteAccount(@CurrentUser() user: AuthenticatedUser) {
    return this.settingsService.deleteAccount(user.id);
  }

  @Patch('preferences')
  async updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.settingsService.updatePreferences(user.id, dto);
  }
}
