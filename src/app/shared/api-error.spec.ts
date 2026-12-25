import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorKey, apiMessage, batchMessage, errorKeys } from './api-error';

describe('Localized API failures', () => {
  it('renders every code in the active language, including partial failures', async () => {
    TestBed.configureTestingModule({imports: [TranslateModule.forRoot()]});
    const tr = TestBed.inject(TranslateService);
    const english = new Map<string, string>();
    for (const lang of 'en fr de es pt it pl ru ar zh ja ko'.split(' ')) {
      const catalog = await (await fetch('/assets/i18n/' + lang + '.json')).json();
      tr.setTranslation(lang, catalog);
      await firstValueFrom(tr.use(lang));
      for (const [code, key] of errorKeys) {
        const message = apiMessage(tr, {error: {code, message: 'private'}});
        const [section, id] = key.split('.');
        expect(message).withContext(lang + ' ' + code).toBe(catalog[section][id].replace('{{max}}', '10'));
        expect(message).not.toMatch(/private|{{/);
        if (lang === 'en') english.set(code, message);
        else expect(message).not.toBe(english.get(code));
      }
      const summary = batchMessage(tr, [{error: 'ALREADY_SHARED'}, {error: 'private'}]);
      expect(summary).toContain(catalog.API_ERRORS.ALREADY_SHARED);
      expect(summary).toContain(catalog.API_ERRORS.SERVER);
      expect(summary).not.toContain('private');
    }
  });
  it('never treats untrusted error text as a translation key', () => {
    expect(apiErrorKey({status: 0})).toBe('API_ERRORS.NETWORK');
    expect(apiErrorKey({status: 500, error: {code: 'LOGIN.TITLE', message: 'private'}})).toBe('API_ERRORS.SERVER');
    expect(apiErrorKey({status: 403})).toBe('API_ERRORS.FORBIDDEN');
  });
});
