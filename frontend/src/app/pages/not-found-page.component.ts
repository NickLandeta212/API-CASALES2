import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="not-found-shell">
      <h1>404</h1>
      <p>La ruta que buscas no existe.</p>
      <a routerLink="/">Volver al inicio</a>
    </main>
  `,
})
export class NotFoundPageComponent {}
