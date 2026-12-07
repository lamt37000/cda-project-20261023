import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../../sidebar/sidebar';

@Component({
  imports: [Sidebar, RouterOutlet],
  selector: 'app-member-layout',
  templateUrl: './member-layout.html',
})
export class MemberLayout {}
