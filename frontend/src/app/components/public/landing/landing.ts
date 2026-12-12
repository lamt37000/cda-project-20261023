import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideCalendarCheck,
  lucideCheck,
  lucideClock,
  lucideDumbbell,
  lucideMapPin,
  lucidePhone,
  lucideUsers,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { GymGallery } from '../gym-gallery/gym-gallery';
import { SubscriptionPlans } from '../subscription-plans/subscription-plans';

/** Anchors to the sections of the page. */
const NAV_LINKS = [
  { href: '#la-salle', label: 'La salle' },
  { href: '#formules', label: 'Formules' },
  { href: '#contact', label: 'Contact' },
] as const;

/** What the gym offers, shown as cards under the hero. */
const HIGHLIGHTS = [
  {
    icon: 'lucideDumbbell',
    title: 'Musculation et cardio',
    text: 'Un plateau équipé pour travailler à votre rythme.',
  },
  {
    icon: 'lucideUsers',
    title: 'Cours collectifs',
    text: 'Des séances encadrées par nos professeurs, pour tous les niveaux.',
  },
  {
    icon: 'lucideCalendarCheck',
    title: 'Réservation en ligne',
    text: 'Réservez et annulez vos séances depuis votre espace membre.',
  },
] as const;

/**
 * Contact details of the gym. Not known yet: to be supplied by the gym (see the user story),
 * until then the page says they are coming.
 */
/** True facts only: what the application already offers. No invented figures or reviews. */
const REASSURANCE = [
  'Abonnement en ligne avec votre seul e-mail',
  'Cours collectifs pour tous les niveaux',
  'Réservation des séances depuis votre espace',
] as const;

const CONTACT: readonly { icon: string; label: string; value: string | null }[] = [
  { icon: 'lucideMapPin', label: 'Adresse', value: null },
  { icon: 'lucideClock', label: 'Horaires', value: null },
  { icon: 'lucidePhone', label: 'Téléphone', value: null },
];

/** Public showcase of the gym (route `/` without a session): rooms, photos, plans, contact. */
@Component({
  selector: 'app-landing',
  imports: [
    NgOptimizedImage,
    RouterLink,
    NgIcon,
    HlmButton,
    LogoKinetik,
    GymGallery,
    SubscriptionPlans,
  ],
  providers: [
    provideIcons({
      lucideArrowRight,
      lucideCalendarCheck,
      lucideCheck,
      lucideClock,
      lucideDumbbell,
      lucideMapPin,
      lucidePhone,
      lucideUsers,
    }),
  ],
  templateUrl: './landing.html',
  host: { class: 'block' },
})
export class Landing {
  protected readonly navLinks = NAV_LINKS;
  protected readonly highlights = HIGHLIGHTS;
  protected readonly reassurance = REASSURANCE;
  protected readonly contact = CONTACT;
  protected readonly hasContactDetails = CONTACT.some((item) => item.value);
}
