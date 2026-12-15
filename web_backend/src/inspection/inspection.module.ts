import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalModule } from '../legal/legal.module';
import { StandardsModule } from '../standards/standards.module';
import { SitesModule } from '../sites/sites.module';
import { HazardType } from '../hazard/entities/hazard-type.entity';
import { Clause } from '../standards/entities/clause.entity';
import { LegalRequirementLink } from '../legal/entities/legal-requirement-link.entity';
import { Team } from '../teams/team.entity';
import { EquipmentTypesController } from './equipment-types.controller';
import { EquipmentType } from './entities/equipment-type.entity';
import { InspectionTemplate } from './entities/inspection-template.entity';
import { InspectionTemplateClause } from './entities/inspection-template-clause.entity';
import { InspectionTemplateEquipmentType } from './entities/inspection-template-equipment-type.entity';
import { InspectionTemplateItem } from './entities/inspection-template-item.entity';
import { InspectionTemplateSection } from './entities/inspection-template-section.entity';
import { InspectionTemplateSite } from './entities/inspection-template-site.entity';
import { InspectionTemplateVersion } from './entities/inspection-template-version.entity';
import { InspectionTemplateController } from './inspection-template.controller';
import { InspectionTemplateService } from './inspection-template.service';

@Module({
  imports: [
    LegalModule,
    StandardsModule,
    SitesModule,
    TypeOrmModule.forFeature([
      InspectionTemplate,
      InspectionTemplateVersion,
      InspectionTemplateSection,
      InspectionTemplateItem,
      InspectionTemplateSite,
      InspectionTemplateEquipmentType,
      InspectionTemplateClause,
      EquipmentType,
      HazardType,
      Clause,
      LegalRequirementLink,
      Team,
    ]),
  ],
  controllers: [InspectionTemplateController, EquipmentTypesController],
  providers: [InspectionTemplateService],
  exports: [InspectionTemplateService],
})
export class InspectionModule {}