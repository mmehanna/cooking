import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { PlateService } from '../services/plate.service';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { SharedPlatesListComponent } from './shared-plates-list.component';

describe('SharedPlatesListComponent', () => {
  let component: SharedPlatesListComponent;
  let fixture: ComponentFixture<SharedPlatesListComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ SharedPlatesListComponent ],
      imports: [IonicModule.forRoot(), FormsModule, TranslateModule.forRoot()],
      providers: [
        { provide: PlateService, useValue: {
          getSharedPlatesWithUser: () => of([]),
          getSharedPlatesByUser: () => of([])
        } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SharedPlatesListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
