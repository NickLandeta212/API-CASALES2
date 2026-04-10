import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from './core/http-client.token';
import { resolveApiBaseUrl } from './core/api-base';
import { tokenInterceptor } from './core/token.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([tokenInterceptor])),
    {
      provide: API_BASE_URL,
      useFactory: resolveApiBaseUrl,
    },
  ],
};
