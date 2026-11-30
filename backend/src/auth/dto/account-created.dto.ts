import { ApiProperty } from '@nestjs/swagger';

/** The only thing sign-up returns: the member's public slug. */
export class AccountCreatedDto {
  @ApiProperty({ example: 'jane-doe' })
  slug!: string;
}
