import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ButtonSample } from './button-sample/button-sample';

@Component({
  imports: [RouterOutlet, ButtonSample],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly clickCount = signal(0);

  protected increment(): void {
    this.clickCount.update((count) => count + 1);
  }
}
