import { ApiProperty } from '@nestjs/swagger';

const nullable = { type: String, nullable: true } as const;

export class CommitteeMemberDto {
  @ApiProperty() name!: string;
  @ApiProperty({
    ...nullable,
    description: 'Null when the member has no public profile any more.',
  })
  slug!: string | null;
  @ApiProperty(nullable) photoUrl!: string | null;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'Row on the page, 1 first.' }) level!: number;
  @ApiProperty(nullable) team!: string | null;
}

export class CommitteeDto {
  @ApiProperty({ ...nullable, description: 'Null before the first session.' })
  session!: string | null;
  @ApiProperty() isCurrent!: boolean;
  @ApiProperty({ type: [CommitteeMemberDto], description: 'In order.' })
  members!: CommitteeMemberDto[];
  @ApiProperty({
    type: [String],
    description: 'Sessions with a committee to show, latest first.',
  })
  sessions!: string[];
}
