import { ApiProperty } from '@nestjs/swagger';

const nullable = { type: String, nullable: true } as const;
const nullableNumber = { type: Number, nullable: true } as const;
export const ITEM_TYPES = ['IMAGE', 'VIDEO_EMBED'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export class AlbumEventDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
}

/** An album in a list (GAL-01). */
export class AlbumCardDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() year!: number;
  @ApiProperty({ ...nullable, description: 'Null for an album of videos.' })
  coverUrl!: string | null;
  @ApiProperty() itemCount!: number;
}

export class AlbumListDto {
  @ApiProperty({ type: [AlbumCardDto] }) items!: AlbumCardDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class GalleryItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ITEM_TYPES }) type!: ItemType;
  @ApiProperty({ description: 'The picture, or the player of a video.' })
  url!: string;
  @ApiProperty({ ...nullableNumber, description: 'Pictures only.' })
  width!: number | null;
  @ApiProperty(nullableNumber) height!: number | null;
  @ApiProperty(nullable) caption!: string | null;
  @ApiProperty(nullable) altText!: string | null;
}

export class AlbumDto extends AlbumCardDto {
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({
    type: AlbumEventDto,
    nullable: true,
    description: 'Only while the event is public (GAL-06).',
  })
  event!: AlbumEventDto | null;
  @ApiProperty({ type: [GalleryItemDto], description: 'One page, in order.' })
  items!: GalleryItemDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
}

export class AdminItemDto extends GalleryItemDto {
  @ApiProperty({ ...nullable, format: 'date' }) takenAt!: string | null;
}

export class EventOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'Year it starts in.' }) year!: number;
}

export class AdminAlbumEventDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
}

export class AdminAlbumDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty() year!: number;
  @ApiProperty({ type: AdminAlbumEventDto, nullable: true })
  event!: AdminAlbumEventDto | null;
  @ApiProperty({ ...nullable, description: 'Null = the first picture.' })
  coverUrl!: string | null;
  @ApiProperty(nullable) deletedAt!: string | null;
  @ApiProperty({ type: [AdminItemDto] }) items!: AdminItemDto[];
}

export class AdminAlbumRowDto extends AlbumCardDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty(nullable) eventTitle!: string | null;
  @ApiProperty(nullable) deletedAt!: string | null;
}

export class AdminAlbumListDto {
  @ApiProperty({ type: [AdminAlbumRowDto] }) items!: AdminAlbumRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class UploadTicketDto {
  @ApiProperty({ format: 'uuid', description: 'Finish the upload with it.' })
  uploadId!: string;
  @ApiProperty({
    description:
      'PUT the file here, once, within two hours. No other credential is needed.',
  })
  url!: string;
}

export class UploadTicketsDto {
  @ApiProperty({ type: [UploadTicketDto] }) uploads!: UploadTicketDto[];
  @ApiProperty({
    description:
      'Place of the first of them behind what the album holds; the next takes the next number.',
  })
  firstOrder!: number;
}
