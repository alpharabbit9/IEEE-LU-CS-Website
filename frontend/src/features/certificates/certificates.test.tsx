import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { BulkIssueWizard } from './components/admin/bulk-issue-wizard';
import { CertificatesView } from './components/admin/certificates-view';
import { MyCertificatesView } from './components/my-certificates-view';
import { VerificationResult } from './components/public/verification-result';
import { VerifyForm } from './components/public/verify-form';
import type { CertificateDetail, CertifiablePerson } from './types';
import { groupCode, readVerificationCode } from './verification-code';

jest.mock('@/lib/api/browser-client', () => ({
  browserApi: jest.fn(),
  PROXY_PREFIX: '/api/proxy/v1',
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
window.PointerEvent ??= MouseEvent as typeof PointerEvent;
beforeEach(() => api.mockReset());

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

const CODE = '0123456789ABCDEFGHJKMNPQRS';
const DETAIL: CertificateDetail = {
  id: 'c1',
  recipient: 'Ada Author',
  title: 'Certificate of Participation',
  type: 'PARTICIPATION',
  event: 'Code Night',
  issueDate: '2026-03-02',
  isRevoked: false,
  issuedBy: 'Rima Reviewer',
  verificationCode: CODE,
  verifyUrl: `https://example.org/verify/${CODE}`,
  qrCode: 'data:image/svg+xml;base64,PHN2Zy8+',
  revokedAt: null,
  revokedBy: null,
  revocationReason: null,
};
const person = (
  name: string,
  roleName: string,
  hasCertificate = false,
): CertifiablePerson => ({
  participationId: name,
  name,
  roleCode: roleName.toUpperCase(),
  roleName,
  type: roleName === 'Speaker' ? 'SPEAKER' : 'PARTICIPATION',
  hasCertificate,
});

describe('verification codes', () => {
  it('are read the way people type or paste them', () => {
    expect(readVerificationCode(` ${CODE.toLowerCase()} `)).toBe(CODE);
    expect(readVerificationCode(groupCode(CODE))).toBe(CODE);
    expect(readVerificationCode(CODE.replace('0', 'O'))).toBe(CODE);
    expect(readVerificationCode(DETAIL.verifyUrl)).toBe(CODE);
    expect(readVerificationCode('CERT-000001')).toBeNull();
  });
});

describe('VerificationResult', () => {
  const valid = {
    status: 'VALID',
    recipient: 'Ada Author',
    title: 'Certificate of Participation',
    type: 'PARTICIPATION',
    event: 'Code Night',
    issueDate: '2026-03-02',
    issuedBy: 'The chapter',
    revokedOn: null,
  } as const;

  it('says valid and shows whose it is', () => {
    render(<VerificationResult result={valid} code={CODE} />);
    expect(
      screen.getByRole('heading', { name: 'This certificate is valid' }),
    ).toBeVisible();
    expect(screen.getByText('Ada Author')).toBeVisible();
    expect(screen.queryByText('Revoked on')).toBeNull();
  });

  it('says revoked, with the day', () => {
    render(
      <VerificationResult
        result={{ ...valid, status: 'REVOKED', revokedOn: '2026-04-01' }}
        code={CODE}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'This certificate was revoked' }),
    ).toBeVisible();
    expect(screen.getByText('1 April 2026')).toBeVisible();
  });

  it('shows nothing about anyone when it is unknown', () => {
    render(<VerificationResult result={{ status: 'INVALID' }} code="X" />);
    expect(
      screen.getByRole('heading', { name: 'We do not know this certificate' }),
    ).toBeVisible();
    expect(screen.queryByRole('term')).toBeNull();
  });
});

it('ties the error to the code field', () => {
  render(<VerifyForm value="abc" error="Too short." />);
  const input = screen.getByLabelText('Verification code');
  expect(input).toBeInvalid();
  expect(input).toHaveValue('abc');
  expect(input).toHaveAccessibleDescription(/Too short\./);
});

describe('BulkIssueWizard', () => {
  beforeEach(() =>
    api.mockImplementation((path, options) => {
      if (options?.method === 'POST') {
        return Promise.resolve({ issued: 2, skipped: ['Omar Other'] });
      }
      return Promise.resolve(
        path.includes('/people')
          ? {
              externalCount: 1,
              people: [
                person('Ada Author', 'Participant'),
                person('Omar Other', 'Participant'),
                person('Sami Speaker', 'Speaker'),
                person('Has One', 'Speaker', true),
              ],
            }
          : [{ id: 'e1', title: 'Code Night' }],
      );
    }),
  );

  it('goes from the event to the result', async () => {
    const user = userEvent.setup();
    show(<BulkIssueWizard />);
    const next = screen.getByRole('button', { name: 'Next: people' });
    expect(next).toBeDisabled();
    await user.click(await screen.findByRole('radio', { name: 'Code Night' }));
    await user.click(next);

    expect(
      screen.getByRole('heading', { name: 'Who gets a certificate?' }),
    ).toHaveFocus();
    expect(await screen.findByLabelText('Has One (has one)')).toBeDisabled();
    expect(screen.getByText(/1 guest is not listed/)).toBeVisible();
    const everyone = screen.getByLabelText<HTMLInputElement>('Everyone (3)');
    await user.click(screen.getByLabelText('All in this role (2)'));
    expect(everyone.indeterminate).toBe(true);
    await user.click(everyone);
    expect(screen.getByRole('status')).toHaveTextContent('3 chosen');
    await user.click(screen.getByRole('button', { name: 'Next: check' }));

    expect(await screen.findByText('Ada Author, Omar Other')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Issue 3 certificates' }),
    );
    expect(
      await screen.findByText(/2 certificates issued for Code Night/),
    ).toBeVisible();
    expect(screen.getByText(/already had one: Omar Other/)).toBeVisible();
    expect(api).toHaveBeenCalledWith('/admin/certificates/bulk', {
      method: 'POST',
      body: expect.objectContaining({
        eventId: 'e1',
        participationIds: ['Ada Author', 'Omar Other', 'Sami Speaker'],
      }) as object,
    });
  });
});

describe('CertificatesView', () => {
  const serve = (detail: CertificateDetail, refuse?: ApiError) =>
    api.mockImplementation((path, options) => {
      if (options?.method === 'POST') {
        if (refuse) return Promise.reject(refuse);
        detail = {
          ...detail,
          isRevoked: true,
          revokedAt: '2026-04-01T04:00:00Z',
          revocationReason: 'Wrong name',
        };
        return Promise.resolve(detail);
      }
      if (path.includes('/events')) return Promise.resolve([]);
      if (path.endsWith('/c1')) return Promise.resolve(detail);
      return Promise.resolve({
        items: [detail],
        total: 1,
        page: 1,
        pageSize: 20,
      });
    });
  const openOne = async () => {
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', {
        name: /^Certificate of Participation ?, Ada Author$/,
      }),
    );
    return user;
  };

  it('revokes only with a reason, and shows it at once', async () => {
    serve(DETAIL);
    show(<CertificatesView canRevoke />);
    const user = await openOne();
    expect(
      await screen.findByRole('link', { name: 'Download' }),
    ).toHaveAttribute('href', '/api/proxy/v1/admin/certificates/c1/pdf');
    await user.click(screen.getByRole('button', { name: 'Revoke' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Revoke this certificate?',
    });
    const confirm = within(dialog).getByRole('button', {
      name: 'Revoke certificate',
    });
    await user.click(confirm);
    expect(within(dialog).getByText('Write why it is revoked.')).toBeVisible();
    await user.type(
      within(dialog).getByLabelText('Why is it revoked?'),
      'Wrong name',
    );
    await user.click(confirm);
    expect(await screen.findByText('Wrong name')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Download' })).toBeNull();
  });

  it('explains a refusal and keeps the dialog open', async () => {
    serve(
      DETAIL,
      new ApiError(422, {
        statusCode: 422,
        code: 'CERTIFICATE_ALREADY_REVOKED',
        message: '',
      }),
    );
    show(<CertificatesView canRevoke />);
    const user = await openOne();
    await user.click(await screen.findByRole('button', { name: 'Revoke' }));
    await user.type(screen.getByLabelText('Why is it revoked?'), 'Wrong name');
    await user.click(
      screen.getByRole('button', { name: 'Revoke certificate' }),
    );
    expect(await screen.findByText(/already revoked/)).toBeVisible();
  });

  it('offers no way to revoke without the permission', async () => {
    serve(DETAIL);
    show(<CertificatesView canRevoke={false} />);
    await openOne();
    await screen.findByRole('link', { name: 'Download' });
    expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull();
  });
});

describe('MyCertificatesView', () => {
  it('lets a valid one be downloaded and explains a revoked one', async () => {
    api.mockResolvedValue([
      DETAIL,
      { ...DETAIL, id: 'c2', title: 'Old', revokedAt: '2026-04-01T04:00:00Z' },
    ]);
    show(<MyCertificatesView />);
    expect(
      await screen.findByRole('link', {
        name: 'Download Certificate of Participation',
      }),
    ).toHaveAttribute('href', '/api/proxy/v1/me/certificates/c1/pdf');
    expect(screen.queryByRole('link', { name: 'Download Old' })).toBeNull();
    expect(screen.getByText(/^Revoked on/)).toBeVisible();
  });

  it('says so when there are none', async () => {
    api.mockResolvedValue([]);
    show(<MyCertificatesView />);
    await waitFor(() =>
      expect(screen.getByText(/No certificates yet/)).toBeVisible(),
    );
  });
});
