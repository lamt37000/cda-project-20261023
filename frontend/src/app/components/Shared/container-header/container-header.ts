import { Component, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
  selector: 'app-container-header',
  styleUrl: './container-header.css',
  templateUrl: './container-header.html',
})
export class ContainerHeader {
  readonly title = input.required<string>();
  readonly text = input.required<string>();
  readonly button = input('');
  readonly buttonClick = output();
}
