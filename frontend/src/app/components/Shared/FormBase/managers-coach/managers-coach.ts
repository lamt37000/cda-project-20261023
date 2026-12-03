import { Component } from '@angular/core';
import { Sidebar } from '../../sidebar/sidebar';
import { TopBar } from '../../top-bar/top-bar';

@Component({
  imports: [Sidebar, TopBar],
  selector: 'app-managers-coach',
  styleUrl: './managers-coach.css',
  templateUrl: './managers-coach.html',
})
export class ManagersCoach {}
