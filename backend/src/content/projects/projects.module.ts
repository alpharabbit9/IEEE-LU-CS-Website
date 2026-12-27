import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { MembersModule } from '../../members/members.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { SubmissionsModule } from '../../submissions/submissions.module.js';
import { PeopleModule } from '../people/people.module.js';
import { TagsModule } from '../tags/tags.module.js';
import { AdminProjectsController } from './admin-projects.controller.js';
import { AdminProjectsService } from './admin-projects.service.js';
import { MeProjectsController } from './me-projects.controller.js';
import { MyProjectsService } from './my-projects.service.js';
import { ProjectLinksService } from './project-links.service.js';
import { ProjectWriter } from './project-writer.service.js';
import { ProjectAdapter } from './project.adapter.js';
import { ProjectsController } from './projects.controller.js';
import { PublicProjectsService } from './public-projects.service.js';
import { ProjectRefsService } from './project-refs.service.js';

/** Projects by members and their teams, published through the shared review (ADR 0033). */
@Module({
  imports: [
    AccessControlModule,
    MembersModule,
    PeopleModule,
    StorageModule,
    SubmissionsModule,
    TagsModule,
  ],
  controllers: [
    ProjectsController,
    MeProjectsController,
    AdminProjectsController,
  ],
  providers: [
    ProjectRefsService,
    ProjectAdapter,
    ProjectWriter,
    ProjectLinksService,
    MyProjectsService,
    AdminProjectsService,
    PublicProjectsService,
  ],
  exports: [ProjectRefsService, ProjectLinksService],
})
export class ProjectsModule {}
