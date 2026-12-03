import { Component, input } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
  selector: 'app-member-header',
  styleUrl: './member-header.css',
  templateUrl: './member-header.html',
})
export class MemberHeader {
  readonly title = input('');
  readonly text = input('');
  readonly button = input('');
}
