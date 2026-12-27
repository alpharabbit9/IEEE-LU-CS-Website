import { ApiProperty } from '@nestjs/swagger';

export class NotificationDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'SUBMISSION_RETURNED' }) type!: string;
  @ApiProperty() title!: string;
  @ApiProperty() message!: string;
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    description: 'Ids of what it is about.',
  })
  data!: Record<string, string>;
  @ApiProperty() isRead!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class NotificationListDto {
  @ApiProperty({ type: [NotificationDto], description: 'Latest first.' })
  items!: NotificationDto[];
  @ApiProperty() unreadCount!: number;
}
