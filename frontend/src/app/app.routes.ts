import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { AppLayoutComponent } from './layout/app-layout.component';
import { DepartamentoDetallePageComponent } from './pages/departamento-detalle-page.component';
import { LoginPageComponent } from './pages/login-page.component';
import { NotFoundPageComponent } from './pages/not-found-page.component';
import { OverviewPageComponent } from './pages/overview-page.component';
import { PublicReservaPageComponent } from './pages/public-reserva-page.component';
import { ResourcePageComponent } from './pages/resource-page.component';

export const routes: Routes = [
  { path: 'login', component: LoginPageComponent },
  { path: 'reservas/public/:token', component: PublicReservaPageComponent },
  { path: 'reservas-publicas/:token', component: PublicReservaPageComponent },
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: OverviewPageComponent },
      { path: 'torres', component: ResourcePageComponent, data: { resource: 'torres' } },
      { path: 'departamentos', component: ResourcePageComponent, data: { resource: 'departamentos' } },
      { path: 'departamentos/:id', component: DepartamentoDetallePageComponent },
      { path: 'personas', component: ResourcePageComponent, data: { resource: 'personas' } },
      { path: 'reservas', component: ResourcePageComponent, data: { resource: 'reservas' } },
      { path: 'usuarios', component: ResourcePageComponent, data: { resource: 'usuarios' } },
    ],
  },
  { path: '**', component: NotFoundPageComponent },
];
