import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Gate } from './gate/gate';

@Component({
  selector: 'app-root',
  imports: [Gate, RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
