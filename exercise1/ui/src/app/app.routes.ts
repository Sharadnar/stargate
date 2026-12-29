import { Routes } from '@angular/router';
import { PeoplePage } from './people/people-page';
import { PersonPage } from './person/person-page';

export const routes: Routes = [
  { path: '', component: PeoplePage },
  { path: 'people/:name', component: PersonPage },
  { path: '**', redirectTo: '' },
];
