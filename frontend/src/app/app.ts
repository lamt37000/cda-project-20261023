import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
//import { ButtonSample } from './button-sample/button-sample';
import { ManagersCoach } from './components/Shared/FormBase/managers-coach/managers-coach';

@Component({
  imports: [RouterOutlet, //ButtonSample, 
    ManagersCoach],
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
