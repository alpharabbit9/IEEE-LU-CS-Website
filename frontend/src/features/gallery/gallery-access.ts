import { forbidden } from 'next/navigation';
import { adminSections, getDashboardAccess } from '@/features/dashboard/access';
import { GALLERY_MANAGE_PERMISSION } from './permissions';

/**
 * False while the dashboard layout shows its own answer (signed out, unavailable); a 403 for an
 * admin of other sections. The API checks both again on every request.
 */
export async function requireGalleryAccess(): Promise<boolean> {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return false;
  const sections = adminSections(access.session);
  if (
    !access.session.permissions.includes(GALLERY_MANAGE_PERMISSION) ||
    (sections !== null && !sections.includes('GALLERY'))
  ) {
    forbidden();
  }
  return true;
}
