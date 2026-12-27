import { ToastProvider } from '@/components/ui/toast';

/** Around both pages, so that "Album removed" is still there after the way back to the list. */
export default function GalleryLayout({
  children,
}: LayoutProps<'/dashboard/gallery'>) {
  return <ToastProvider>{children}</ToastProvider>;
}
