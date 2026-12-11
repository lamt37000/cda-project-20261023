import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

export type GalleryPhoto = { src: string; alt: string };

/** Photos of the gym (public/images/landing, sources in CREDITS.md). The first one is shown large. */
export const GALLERY_PHOTOS: readonly GalleryPhoto[] = [
  { src: 'images/landing/weights-area.webp', alt: 'Plateau de musculation avec bancs et haltères' },
  { src: 'images/landing/cardio-area.webp', alt: 'Espace cardio avec tapis de course et vélos' },
  { src: 'images/landing/group-class.webp', alt: 'Cours collectif dans la grande salle' },
  { src: 'images/landing/stretching-area.webp', alt: 'Espace étirements avec tapis au sol' },
  { src: 'images/landing/reception.webp', alt: 'Accueil de la salle Kinetik' },
];

/** Gym photo gallery: a mosaic on large screens, a single column on mobile. */
@Component({
  selector: 'app-gym-gallery',
  imports: [NgOptimizedImage],
  templateUrl: './gym-gallery.html',
  host: { class: 'block' },
})
export class GymGallery {
  protected readonly photos = GALLERY_PHOTOS;
}
