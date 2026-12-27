import { Module } from '@nestjs/common';
import { MembersModule } from '../../members/members.module.js';
import { ContributorsService } from './contributors.service.js';
import { MeMemberOptionsController } from './me-member-options.controller.js';

@Module({
  imports: [MembersModule],
  controllers: [MeMemberOptionsController],
  providers: [ContributorsService],
  exports: [ContributorsService],
})
export class PeopleModule {}
