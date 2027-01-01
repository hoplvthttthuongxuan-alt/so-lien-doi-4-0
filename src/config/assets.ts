const LEGACY_EMBLEM_FILENAMES = [
  'emblem_doi_tntp_1798734550654.jpg',
  'huy_hieu_doi_tntp_1798766954436.jpg',
];

export const APP_ASSETS = {
  emblem: '/assets/aistudio/image_77888ee8.png',
  bannerPhoto: '/src/assets/images/banner_hoat_dong_doi_1798734553786.jpg',
  galleryGreenSchool: '/src/assets/images/gallery_ke_hoach_nho_1798734553792.jpg',
  galleryFlagSalute: '/src/assets/images/gallery_chao_co_1798734555158.jpg',
} as const;

export function isSafeImageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  return false;
}

export function resolveEmblemUrl(url: string | undefined | null): string {
  if (
    !url ||
    !isSafeImageUrl(url) ||
    LEGACY_EMBLEM_FILENAMES.some((name) => url.includes(name))
  ) {
    return APP_ASSETS.emblem;
  }
  return url.trim();
}
