import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { AUDIT_READ_PERMISSION } from '../../access-control/permission-codes.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AuditLogsService } from './audit-logs.service.js';
import { AuditLogListDto } from './dto/audit-log.dto.js';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs.query.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

/** Read-only: there is no route that edits or deletes an audit entry (plan.md Phase 07). */
@ApiTags('admin: audit log')
@ApiBearerAuth()
@RequirePermission(AUDIT_READ_PERMISSION)
@Controller('admin/audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @Get()
  @ApiOperation({
    summary: 'List audit entries, newest first',
    description:
      'Each entry names who acted and who it was about, and lists the changed fields. Private ' +
      'fields are redacted and internal ids are never returned.',
  })
  @ApiOkResponse({ type: AuditLogListDto })
  @error(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR — a filter is invalid, or the date range ends before it starts.',
  )
  @error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
  @error(
    HttpStatus.FORBIDDEN,
    'INSUFFICIENT_PERMISSION — needs audit.read (Executive Admin or Super Admin).',
  )
  list(@Query() query: ListAuditLogsQueryDto): Promise<AuditLogListDto> {
    return this.auditLogs.list(query);
  }
}
