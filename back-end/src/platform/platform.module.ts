import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformSetting } from './entities/platform-setting.entity';
import { PlatformService } from './platform.service';
import { PlatformController } from './platform.controller';
import { FeatureFlagGuard } from '../common/guards/feature-flag.guard';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([PlatformSetting])],
  controllers: [PlatformController],
  providers: [PlatformService, FeatureFlagGuard],
  exports: [PlatformService, FeatureFlagGuard],
})
export class PlatformModule {}
