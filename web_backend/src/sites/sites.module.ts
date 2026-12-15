import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Site } from './entities/site.entity';
import { SiteArea } from './entities/site-area.entity';
import { SitesController } from './sites.controller';
import { SitesService } from './sites.service';
import { User } from '../user/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Site, SiteArea, User])],
  controllers: [SitesController],
  providers: [SitesService],
  exports: [SitesService],
})
export class SitesModule {}