import { Component, input } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-logo-kinetik',
  styleUrl: './logo-kinetik.css',
  templateUrl: './logo-kinetik.html',
})
export class LogoKinetik {
  showName = input(true);

  size = input<'small' | 'medium' | 'large'>('medium');
}