import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-layout.component.html',
})
export class AppLayoutComponent {
  mobileNavOpen = false;

  constructor(
    public readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  get links() {
    const role = this.auth.currentUser?.role;

    return [
      { to: '/', label: 'Resumen', roles: ['admin_general', 'admin_conjunto', 'condomino'] },
      { to: '/torres', label: 'Torres', roles: ['admin_general', 'admin_conjunto'] },
      { to: '/departamentos', label: 'Departamentos', roles: ['admin_general', 'admin_conjunto', 'condomino'] },
      { to: '/personas', label: 'Personas', roles: ['admin_general', 'admin_conjunto', 'condomino'] },
      { to: '/reservas', label: 'Reservas', roles: ['admin_general', 'admin_conjunto', 'condomino'] },
      { to: '/usuarios', label: 'Usuarios', roles: ['admin_general'] },
    ].filter((link) => !!role && link.roles.includes(role));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
