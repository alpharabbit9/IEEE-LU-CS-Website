import { ApiProperty } from '@nestjs/swagger';

/** A section a Department Admin can be given (`content_domains`, schema.md §8.5). */
export class ContentDomainDto {
  @ApiProperty({ example: 'GALLERY' })
  code!: string;

  @ApiProperty({ example: 'Gallery' })
  name!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Administer the gallery content domain.',
  })
  description!: string | null;
}
