import { Component } from '@angular/core';
import { Sidebar } from '../../sidebar/sidebar';
import { TopBar } from '../../top-bar/top-bar';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [Sidebar, TopBar, RouterOutlet],
  selector: 'app-managers-coach',
  templateUrl: './managers-coach.html',
})
export class ManagersCoach {}
