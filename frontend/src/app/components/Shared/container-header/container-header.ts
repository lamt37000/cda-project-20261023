import { Component, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
  selector: 'app-container-header',
  templateUrl: './container-header.html',
})
export class ContainerHeader {
  readonly headerTitle = input.required<string>();
  readonly headerSubTitle = input.required<string>();
  readonly headerButtonLabel = input<string>('');
  readonly headerButtonClick = output();
}
