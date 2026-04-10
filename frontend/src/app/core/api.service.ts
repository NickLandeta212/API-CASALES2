import { HttpClient } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './http-client.token';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(
    private readonly http: HttpClient,
    @Inject(API_BASE_URL) public readonly baseUrl: string,
  ) {}

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(this.buildUrl(path));
  }

  post<T>(path: string, payload: unknown): Observable<T> {
    return this.http.post<T>(this.buildUrl(path), payload);
  }

  put<T>(path: string, payload: unknown): Observable<T> {
    return this.http.put<T>(this.buildUrl(path), payload);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.buildUrl(path));
  }

  buildAssetUrl(assetPath: string): string {
    if (!assetPath) return '';
    if (/^https?:\/\//i.test(assetPath)) return assetPath;
    return new URL(assetPath, `${this.baseUrl}/`).toString();
  }

  private buildUrl(path: string): string {
    return `${this.baseUrl}${path}`;
  }
}
