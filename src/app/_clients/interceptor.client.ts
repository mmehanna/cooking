import { Injectable, Injector } from '@angular/core';
import { HttpContextToken, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { ToastController } from '@ionic/angular';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../plates/services/auth.service';
import { apiErrorKey } from '../shared/api-error';
import { API_BASE_URL } from './api-url';

export const INLINE_LOAD_ERROR = new HttpContextToken(() => false);

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private lastNotice = { key: '', time: 0 };

  constructor(private authService: AuthService, private injector: Injector) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!req.url.startsWith(API_BASE_URL + '/')) return next.handle(req);
    const token = this.authService.getToken();
    const request = token ? req.clone({setHeaders: {Authorization: 'Bearer ' + token}}) : req;
    // Mutations display contextual feedback in the calling page.
    if (req.method !== 'GET' || req.context.get(INLINE_LOAD_ERROR)) return next.handle(request);
    return next.handle(request).pipe(tap({error: error => void this.showLoadError(error)}));
  }

  private async showLoadError(error: unknown) {
    const tr = this.injector.get(TranslateService);
    const key = apiErrorKey(error);
    const notice = tr.currentLang + ':' + key;
    const time = Date.now();
    if (notice === this.lastNotice.key && time - this.lastNotice.time < 3000) return;
    this.lastNotice = { key: notice, time };
    const message = await firstValueFrom(tr.get(key, { max: 10 }));
    const toast = await this.injector.get(ToastController).create({
      message, color: 'danger', duration: 4000
    });
    await toast.present();
  }
}
