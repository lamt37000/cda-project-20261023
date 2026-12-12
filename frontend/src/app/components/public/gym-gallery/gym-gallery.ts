import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

export type GalleryPhoto = { src: string; alt: string };

/**
 * Illustration photos (public/images/landing, sources and licences in CREDITS.md): they are not
 * pictures of the gym itself, so the alternative texts only describe what they show.
 * The first one is shown large.
 */
export const GALLERY_PHOTOS: readonly GalleryPhoto[] = [
  {
    src: 'images/landing/stretching-area.webp',
    alt: 'Médecine-balls posés sur un sol de salle de sport',
  },
  {
    src: 'images/landing/weights-area.webp',
    alt: 'Haltères et disques de musculation sur un rack',
  },
  {
    src: 'images/landing/cardio-area.webp',
    alt: 'Silhouette d’une personne sur un vélo de spinning, en contre-jour',
  },
  { src: 'images/landing/locker-room.webp', alt: 'Vestiaires avec casiers métalliques et bancs' },
];

/**
 * Photo gallery: a mosaic on large screens, two columns on mobile. The first photo is wide, and
 * the last one too when the count is even.
 */
@Component({
  selector: 'app-gym-gallery',
  imports: [NgOptimizedImage],
  templateUrl: './gym-gallery.html',
  host: { class: 'block' },
})
export class GymGallery {
  protected readonly photos = GALLERY_PHOTOS;
}
