import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { FamilyManagementComponent } from '../plates/family-management/family-management.component';
import { SharedPlatesListComponent } from '../plates/shared-plates-list/shared-plates-list.component';
import { MascotGuideComponent } from './mascot-guide/mascot-guide.component';



@NgModule({
  declarations: [
    FamilyManagementComponent,
    SharedPlatesListComponent,
    MascotGuideComponent
  ],
  imports: [
    CommonModule,
    IonicModule,
    FormsModule,
    TranslateModule
  ],
  exports: [
    FamilyManagementComponent,
    SharedPlatesListComponent,
    MascotGuideComponent,
    TranslateModule
  ]
})
export class SharedModule { }
