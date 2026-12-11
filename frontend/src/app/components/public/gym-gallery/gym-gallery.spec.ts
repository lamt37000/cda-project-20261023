import { TestBed } from '@angular/core/testing';
import { GALLERY_PHOTOS, GymGallery } from './gym-gallery';

describe('GymGallery', () => {
  it('shows every photo with its alternative text', async () => {
    const fixture = TestBed.createComponent(GymGallery);
    await fixture.whenStable();

    const images: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));
    expect(images).toHaveLength(GALLERY_PHOTOS.length);
    images.forEach((image, index) => {
      expect(image.getAttribute('src')).toContain(GALLERY_PHOTOS[index].src);
      expect(image.alt).toBe(GALLERY_PHOTOS[index].alt);
      expect(image.alt.length).toBeGreaterThan(0);
    });
  });

  it('loads the gallery photos lazily, below the fold', async () => {
    const fixture = TestBed.createComponent(GymGallery);
    await fixture.whenStable();

    const images: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));
    expect(images.every((image) => image.getAttribute('loading') === 'lazy')).toBe(true);
  });
});
