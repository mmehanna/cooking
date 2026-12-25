import { Injector } from '@angular/core';
import { HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { IonicModule, ToastController } from '@ionic/angular';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthInterceptor } from '../_clients/interceptor.client';
import { API_BASE_URL } from '../_clients/api-url';
import { LoginPage } from '../login/login.page';
import { AuthService } from '../plates/services/auth.service';

describe('API error display', () => {
  it('renders a login failure and sends localized load errors to Ionic in each language', async () => {
    const auth = jasmine.createSpyObj('AuthService', ['login', 'getToken']);
    auth.login.and.returnValue(throwError(() => ({status: 401, error: {code: 'GOOGLE_LOGIN'}})));
    const present = jasmine.createSpy('present');
    const create = jasmine.createSpy('create').and.resolveTo({present});
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, IonicModule.forRoot(), TranslateModule.forRoot(), RouterTestingModule],
      declarations: [LoginPage],
      providers: [{provide: AuthService, useValue: auth}, {provide: ToastController, useValue: {create}}]
    }).compileComponents();
    const tr = TestBed.inject(TranslateService);
    const interceptor = new AuthInterceptor(auth, TestBed.inject(Injector));
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.loginForm.setValue({email: 'test@example.org', password: 'example'});
    await page.onSubmit();
    for (const lang of 'en fr de es pt it pl ru ar zh ja ko'.split(' ')) {
      const data = await (await fetch('/assets/i18n/' + lang + '.json')).json();
      tr.setTranslation(lang, data);
      await firstValueFrom(tr.use(lang));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[role=alert]').textContent.trim())
        .withContext(lang).toBe(data.API_ERRORS.GOOGLE_LOGIN);
      const request = new HttpRequest('GET', API_BASE_URL + '/plates');
      const handler = {handle: () => throwError(() => ({status: 0}))};
      await expectAsync(firstValueFrom(interceptor.intercept(request, handler))).toBeRejected();
      expect(create.calls.mostRecent().args[0].message).withContext(lang).toBe(data.API_ERRORS.NETWORK);
    }
    expect(present).toHaveBeenCalledTimes(12);
  });
});
