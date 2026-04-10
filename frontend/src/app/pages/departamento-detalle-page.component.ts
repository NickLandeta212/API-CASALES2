import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-departamento-detalle-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">Departamento</p>
          <h2>Inspeccion de personas registradas</h2>
          <p class="subtitle">Visualiza cuantas personas hay en este departamento y su detalle.</p>
        </div>
      </header>

      <p class="error-box" *ngIf="error">{{ error }}</p>

      <section class="panel">
        <div class="crud-head">
          <div>
            <h3 style="margin-bottom: 8px;">
              {{ loading || !departamento ? 'Cargando departamento...' : ('Torre ' + departamento.torre_numero + ' · Dpto ' + departamento.numero) }}
            </h3>
            <p class="muted-note" style="margin: 0;">
              {{ loading ? 'Calculando ocupacion...' : ('Personas registradas: ' + personas.length + ' (cupo ' + ocupacion + ')') }}
            </p>
          </div>

          <a routerLink="/departamentos" class="ghost link-btn">Volver a departamentos</a>
        </div>

        <div class="detail-grid">
          <article class="stat-card">
            <h3>Personas registradas</h3>
            <p>{{ loading ? '...' : personas.length }}</p>
          </article>

          <article class="stat-card">
            <h3>Cupo maximo</h3>
            <p>10</p>
          </article>

          <article class="stat-card">
            <h3>Espacios disponibles</h3>
            <p>{{ loading ? '...' : espaciosDisponibles }}</p>
          </article>
        </div>
      </section>

      <section class="panel">
        <h3>Listado de personas</h3>
        <p *ngIf="loading">Cargando...</p>
        <p *ngIf="!loading && personas.length === 0">No hay personas registradas en este departamento.</p>

        <ul class="plain-list" *ngIf="!loading && personas.length > 0">
          <li *ngFor="let persona of personas">
            <strong>{{ persona.nombres }} {{ persona.apellidos }}</strong>
            · Documento: {{ persona.documento }} · Tipo: {{ persona.tipo_ocupacion }}
            <span *ngIf="persona.telefono"> · Telefono: {{ persona.telefono }}</span>
          </li>
        </ul>
      </section>
    </section>
  `,
})
export class DepartamentoDetallePageComponent implements OnInit {
  loading = true;
  error = '';
  departamento: any = null;
  personas: any[] = [];

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  get ocupacion(): string {
    return `${this.personas.length}/10`;
  }

  get espaciosDisponibles(): number {
    return Math.max(0, 10 - this.personas.length);
  }

  ngOnInit(): void {
    if (!this.auth.hasRole(['admin_general', 'admin_conjunto', 'condomino'])) {
      this.router.navigateByUrl('/');
      return;
    }

    const id = this.router.url.split('/').pop() || '';

    this.loading = true;
    this.error = '';

    forkJoin([
      this.api.get<any>(`/departamentos/${id}`),
      this.api.get<any[]>('/personas'),
    ]).subscribe({
      next: ([departamento, personas]) => {
        this.departamento = departamento;
        this.personas = personas.filter((item) => Number(item.departamento_id) === Number(id));
      },
      error: (requestError) => {
        this.error = requestError?.error?.message || 'No se pudo cargar el detalle del departamento';
      },
      complete: () => {
        this.loading = false;
      },
    });
  }
}
