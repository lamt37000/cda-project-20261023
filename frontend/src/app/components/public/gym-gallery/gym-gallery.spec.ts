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

  it('widens the first photo, and the last one when the count is even, so no cell stays empty', async () => {
    const fixture = TestBed.createComponent(GymGallery);
    await fixture.whenStable();

    const tiles: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
    const wide = tiles.map((tile) => tile.classList.contains('col-span-2'));
    const lastIsWide = GALLERY_PHOTOS.length % 2 === 0;
    expect(wide).toEqual(tiles.map((_, i) => i === 0 || (lastIsWide && i === tiles.length - 1)));
    expect(tiles[0].classList).toContain('lg:row-span-2');
  });

  it('loads the gallery photos lazily, below the fold', async () => {
    const fixture = TestBed.createComponent(GymGallery);
    await fixture.whenStable();

    const images: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));
    expect(images.every((image) => image.getAttribute('loading') === 'lazy')).toBe(true);
  });
});
