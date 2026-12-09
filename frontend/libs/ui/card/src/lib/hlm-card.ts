import { Directive, input } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';
import { type VariantProps, cva } from 'class-variance-authority';
import { HlmCardConfig, injectHlmCardConfig } from './hlm-card.token';

const cardVariants = cva(
  'ring-foreground/10 gap-(--card-spacing) overflow-hidden rounded-xl py-(--card-spacing) text-sm shadow-xs ring-1 [--card-spacing:--spacing(6)] has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(4)] *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl group/card flex flex-col',
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        // Kinetik: highlighted card (e.g. member goal)
        dark: 'bg-brand-night text-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export type CardVariants = VariantProps<typeof cardVariants>;

@Directive({
  selector: '[hlmCard],hlm-card',
  exportAs: 'hlmCard',
  host: {
    'data-slot': 'card',
    '[attr.data-size]': 'size()',
    '[attr.data-variant]': 'variant()',
  },
})
export class HlmCard {
  private readonly _defaultConfig = injectHlmCardConfig();
  public readonly size = input<HlmCardConfig['size']>(this._defaultConfig.size);
  public readonly variant = input<CardVariants['variant']>('default');

  constructor() {
    classes(() => cardVariants({ variant: this.variant() }));
  }
}
