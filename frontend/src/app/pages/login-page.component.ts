import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="login-shell">
      <section class="login-card">
        <div class="login-hero">
          <img class="login-logo" src="assets/casales-san-pedro-logo.svg" alt="Casales San Pedro">
          <div>
            <p class="eyebrow">CASALES SAN PEDRO</p>
            <h1>Panel de Gestion</h1>
            <p class="subtitle">Ingresa con tu cuenta para administrar torres, departamentos, personas y reservas.</p>
          </div>
        </div>

        <form (ngSubmit)="handleSubmit()" class="login-form">
          <label>
            Usuario / apodo
            <input type="text" [(ngModel)]="email" name="email" required autocomplete="username">
          </label>

          <label>
            Password
            <input type="password" [(ngModel)]="password" name="password" required autocomplete="current-password">
          </label>

          <p class="error-box" *ngIf="error">{{ error }}</p>

          <button type="submit" [disabled]="submitting">
            {{ submitting ? 'Ingresando...' : 'Entrar' }}
          </button>
        </form>
      </section>
    </main>
  `,
})
export class LoginPageComponent {
  email = 'admin@conjunto.com';
  password = 'Admin123*';
  error = '';
  submitting = false;
  private submitTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {
    if (this.auth.currentUser) {
      this.router.navigateByUrl('/');
    }
  }

  async handleSubmit(): Promise<void> {
    this.error = '';
    this.submitting = true;

    if (this.submitTimeoutId) {
      clearTimeout(this.submitTimeoutId);
    }

    this.submitTimeoutId = setTimeout(() => {
      if (this.submitting) {
        this.error = 'Tiempo de espera agotado. Verifica la conexion con el backend e intenta de nuevo.';
        this.submitting = false;
      }
    }, 12000);

    try {
      await firstValueFrom(this.auth.login(this.email, this.password));
      await this.router.navigateByUrl('/');
      return;
    } catch (requestError: any) {
      this.error = requestError?.error?.message || requestError?.message || 'No se pudo iniciar sesion';
    } finally {
      this.submitting = false;
      if (this.submitTimeoutId) {
        clearTimeout(this.submitTimeoutId);
        this.submitTimeoutId = null;
      }
    }
  }
}
