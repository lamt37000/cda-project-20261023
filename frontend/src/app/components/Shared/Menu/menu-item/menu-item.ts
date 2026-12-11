import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

@Component({
  imports: [RouterLink, RouterLinkActive, NgIcon],
  selector: 'app-menu-item',
  templateUrl: './menu-item.html',
})
export class MenuItem {
  readonly label = input.required<string>();
  readonly icon = input.required<string>();
  readonly link = input.required<string>();
  readonly collapsed = input(false);
}
