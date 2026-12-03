import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';

@Component({
  imports: [RouterLink, HlmBadgeImports, HlmButtonImports, HlmCardImports],
  selector: 'app-not-found',
  templateUrl: './not-found.html',
})
export class NotFound {
  protected readonly url = inject(Router).url;
}
