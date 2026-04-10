import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-overview-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-stack">
      <header class="page-header">
        <div>
          <p class="eyebrow">CASALES SAN PEDRO</p>
          <h2>Bienvenido, {{ auth.currentUser?.nombre }}</h2>
          <p class="subtitle">Vista rapida del sistema y actividad reciente.</p>
        </div>
      </header>

      <p class="error-box" *ngIf="error">{{ error }}</p>

      <section class="stats-grid">
        <article class="stat-card" *ngFor="let card of cards">
          <h3>{{ card.title }}</h3>
          <p>{{ loading ? '...' : card.value }}</p>
        </article>
      </section>

      <section class="panel">
        <h3>Reservas recientes</h3>
        <p *ngIf="loading">Cargando...</p>
        <p *ngIf="!loading && recentReservas.length === 0">No hay reservas registradas.</p>

        <ul class="plain-list" *ngIf="!loading && recentReservas.length > 0">
          <li *ngFor="let item of recentReservas">
            <strong>{{ item.fecha }}</strong> · Torre {{ item.torre_numero }} · Dpto {{ item.departamento_numero }} · {{ item.estado }}
          </li>
        </ul>
      </section>
    </section>
  `,
})
export class OverviewPageComponent implements OnInit {
  loading = true;
  error = '';
  summary = { torres: 0, departamentos: 0, personas: 0, reservas: 0 };
  recentReservas: any[] = [];

  constructor(
    private readonly api: ApiService,
    public readonly auth: AuthService,
  ) {}

  get cards() {
    return [
      { title: 'Torres', value: this.summary.torres },
      { title: 'Departamentos', value: this.summary.departamentos },
      { title: 'Personas', value: this.summary.personas },
      { title: 'Reservas', value: this.summary.reservas },
    ];
  }

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.loading = true;
    this.error = '';

    forkJoin([
      this.api.get<any[]>('/torres'),
      this.api.get<any[]>('/departamentos'),
      this.api.get<any[]>('/personas'),
      this.api.get<any[]>('/reservas'),
    ]).subscribe({
      next: ([torres, departamentos, personas, reservas]) => {
        this.summary = {
          torres: torres.length,
          departamentos: departamentos.length,
          personas: personas.length,
          reservas: reservas.length,
        };

        this.recentReservas = reservas.slice(0, 5);
      },
      error: (requestError) => {
        this.error = requestError?.error?.message || 'No se pudo cargar el resumen';
      },
      complete: () => {
        this.loading = false;
      },
    });
  }
}
