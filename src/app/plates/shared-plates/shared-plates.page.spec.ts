import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { PlateService } from '../services/plate.service';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { SharedPlatesPage } from './shared-plates.page';
import { IonicModule } from '@ionic/angular';
import { SharedPlatesListComponent } from '../shared-plates-list/shared-plates-list.component';

describe('SharedPlatesPage', () => {
  let component: SharedPlatesPage;
  let fixture: ComponentFixture<SharedPlatesPage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [SharedPlatesPage, SharedPlatesListComponent],
      imports: [IonicModule.forRoot(), FormsModule, TranslateModule.forRoot()],
      providers: [
        { provide: PlateService, useValue: {
          getSharedPlatesWithUser: () => of([]),
          getSharedPlatesByUser: () => of([])
        } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(SharedPlatesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('renders the shared plates title in all supported languages', async () => {
    const service = TestBed.inject(TranslateService);
    for (const lang of 'ar de en es fr it ja ko pl pt ru zh'.split(' ')) {
      const catalog = await (await fetch('/assets/i18n/' + lang + '.json')).json();
      const title = catalog.SHARED_PLATES.TITLE;
      service.setTranslation(lang, catalog);
      service.use(lang);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('ion-title').textContent.trim()).toBe(title);
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
