import { FamilyService } from '../services/family.service';
import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { PlateService } from '../services/plate.service';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { SharePlateModalComponent } from './share-plate-modal.component';

describe('SharePlateModalComponent', () => {
  let component: SharePlateModalComponent;
  let fixture: ComponentFixture<SharePlateModalComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ SharePlateModalComponent ],
      imports: [IonicModule.forRoot(), FormsModule, TranslateModule.forRoot()],
      providers: [
        { provide: FamilyService, useValue: { getUserFamilies: () => of([]) } },
        { provide: PlateService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SharePlateModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
