import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { MembersModule } from '../../members/members.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { SubmissionsModule } from '../../submissions/submissions.module.js';
import { TagsModule } from '../tags/tags.module.js';
import { AdminPostsController } from './admin-posts.controller.js';
import { AdminPostsService } from './admin-posts.service.js';
import { MePostsController } from './me-posts.controller.js';
import { MyPostsService } from './my-posts.service.js';
import { PostWriter } from './post-writer.service.js';
import { PostAdapter } from './post.adapter.js';
import { PostsController } from './posts.controller.js';
import { PublicPostsService } from './public-posts.service.js';

/** Posts by members, published through the shared review (ADR 0032). */
@Module({
  imports: [
    AccessControlModule,
    MembersModule,
    StorageModule,
    SubmissionsModule,
    TagsModule,
  ],
  controllers: [PostsController, MePostsController, AdminPostsController],
  providers: [
    PostAdapter,
    PostWriter,
    MyPostsService,
    AdminPostsService,
    PublicPostsService,
  ],
})
export class PostsModule {}
