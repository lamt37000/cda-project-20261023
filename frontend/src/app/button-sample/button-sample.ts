import { Component, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
  selector: 'app-button-sample',
  styleUrl: './button-sample.css',
  templateUrl: './button-sample.html',
})
export class ButtonSample {
  protected readonly clickCount = signal(0);

  protected increment(): void {
    this.clickCount.update((count) => count + 1);
  }
}
