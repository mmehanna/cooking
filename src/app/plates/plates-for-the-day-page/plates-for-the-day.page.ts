import { apiMessage } from '../../shared/api-error';
import { TranslateService } from '@ngx-translate/core';
import {Component, OnInit} from '@angular/core';
import {formatDate} from "@angular/common";
import {Subscription, firstValueFrom} from "rxjs";
import {Router} from "@angular/router";

import {CalendarEvent} from "angular-calendar";
import {PlateService} from "../services/plate.service";
import {listPlatesForTargetedDateModel} from "../../_clients/models/list-plates-for-targeted-date.model";
import {AlertController, ToastController} from "@ionic/angular";

@Component({
  selector: 'app-reorder',
  templateUrl: 'plates-for-the-day.page.html',
  styleUrls: ['plates-for-the-day.page.scss']
})
export class PlatesForTheDayPage implements OnInit {
  public linkPlateListToDates: listPlatesForTargetedDateModel[];
  public breakfastPlates: listPlatesForTargetedDateModel[] = [];
  public lunchPlates: listPlatesForTargetedDateModel[] = [];
  public dinnerPlates: listPlatesForTargetedDateModel[] = [];
  private selectedDate: string;
  private subscription = new Subscription();
  viewDate: Date = new Date();
  events: CalendarEvent[] = [];

  constructor(
    public translate: TranslateService,
    public plateService: PlateService,
    private platesService: PlateService,
    private alertController: AlertController,
    private router: Router,
    private toastController: ToastController
  ) {
  }

  ngOnInit(): void {
    this.plateService.getPlates().subscribe(plates => {
      this.events = plates.map(plate => ({
        start: new Date(plate.date),
        title: plate.name,
        color: {primary: '#ad2121', secondary: '#FAE3E3'}
      }));
    });
  }

  public onSelectDate() {
    console.log('Date selected in plate service (before formatting):', this.plateService.date);
    if (this.plateService.date) {
      const formattedDate = formatDate(this.plateService.date, 'yyyy-MM-dd', 'en-US');
      console.log('Formatted date for API call:', formattedDate);
      // Mettre à jour explicitement la date formatée
      this.plateService.date = formattedDate;
      // Stocker la date sélectionnée dans notre variable locale
      this.selectedDate = formattedDate;
      console.log('Updated plate service date:', this.plateService.date);
      console.log('Stored selected date:', this.selectedDate);
      this.listPlatesForTargetedDate(formattedDate);
    }
  }

  private listPlatesForTargetedDate(formattedDate: string) {
    console.log('Fetching plates for date:', formattedDate);
    const foodListSubscription$ = this.plateService
      .listPlatesForTargetedDate(formattedDate)
      .subscribe((linkFoodListToDates: listPlatesForTargetedDateModel[]) => {
        console.log('Received plates for date:', formattedDate, 'Plates:', linkFoodListToDates);
        this.linkPlateListToDates = linkFoodListToDates;

        // Separate plates by meal type
        this.breakfastPlates = linkFoodListToDates.filter(plate => plate.mealType === 'breakfast');
        this.lunchPlates = linkFoodListToDates.filter(plate => plate.mealType === 'lunch');
        this.dinnerPlates = linkFoodListToDates.filter(plate => plate.mealType === 'dinner' || !plate.mealType);

        console.log('Breakfast plates:', this.breakfastPlates);
        console.log('Lunch plates:', this.lunchPlates);
        console.log('Dinner plates:', this.dinnerPlates);
      });
    this.subscription.add(foodListSubscription$);
  }

  public onDateChange(event: any): void {
    const date = event.detail.value.split('T')[0];
  }

  public async deleteSpecificPlate(plateId: string) {
    // Log the date when the method is called
    console.log('deleteSpecificPlate called with plateId:', plateId, 'and current date:', this.plateService.date, 'and selectedDate:', this.selectedDate);

    const alert = await this.alertController.create({
      header: this.translate.instant('PLATES_FOR_DAY.CONFIRM_DELETE'),
      message: this.translate.instant('PLATES_FOR_DAY.DELETE_SPECIFIC_MESSAGE'),
      buttons: [
        {
          text: this.translate.instant('PLATES_FOR_DAY.CANCEL'),
          role: 'cancel',
        },
        {
          text: this.translate.instant('PLATES_FOR_DAY.DELETE'),
          handler: async () => {
            // Log the date when the delete handler is executed
            console.log('Delete handler executed with plateId:', plateId, 'and date:', this.plateService.date, 'and selectedDate:', this.selectedDate);

            try {
              // Use the locally stored selected date instead of the service date
              // which might have been changed by other operations
              const formattedDate = this.selectedDate;
              console.log('Using stored date for deletion:', formattedDate);

              // Call the service to delete this specific plate
              await firstValueFrom(this.platesService.deleteSpecificPlateForDay(plateId, formattedDate));

              // Show success message
              const successToast = await this.toastController.create({
                message: this.translate.instant('PLATES_FOR_DAY.DELETE_SUCCESS'),
                duration: 2000,
                color: 'success'
              });
              await successToast.present();

              // Refresh the data to reflect the deletion
              this.listPlatesForTargetedDate(formattedDate);

            } catch (error: any) {
              console.error('Error deleting plate:', error);

              // Show error message to user
              const errorToast = await this.toastController.create({
                message: apiMessage(this.translate, error, 'PLATES_FOR_DAY.DELETE_FAILED'),
                duration: 3000,
                color: 'danger'
              });
              await errorToast.present();
            }
          },
        },
      ],
    });

    await alert.present();
  }

  public async deletePlateForDay(targetedDate: string) {
    console.log(targetedDate);
    console.log("dans le viewModel: " + targetedDate);
    console.log(this.linkPlateListToDates);

    // Formater la date pour n'avoir que YYYY-MM-DD
    const formattedDate = formatDate(new Date(targetedDate), 'yyyy-MM-dd', 'en-US');

    const alert = await this.alertController.create({
      header: this.translate.instant('PLATES_FOR_DAY.CONFIRM_DELETE'),
      message: this.translate.instant('PLATES_FOR_DAY.DELETE_ALL_CONFIRM'),
      buttons: [
        {
          text: this.translate.instant('PLATES_FOR_DAY.CANCEL'),
          role: 'cancel',
        },
        {
          text: this.translate.instant('PLATES_FOR_DAY.DELETE'),
          handler: async () => {
            try {
              await firstValueFrom(this.platesService.deletePlateForDay(formattedDate));

              // Show success message
              const successToast = await this.toastController.create({
                message: this.translate.instant('PLATES_FOR_DAY.ALL_DELETED_SUCCESS'),
                duration: 2000,
                color: 'success'
              });
              await successToast.present();
            } catch (error: any) {
              console.error('Error deleting plate:', error);

              // Check if it's a 404 error (no plates found) and handle appropriately
              if (error.status === 404 || (error.error && error.error.statusCode === 404)) {
                // This means there were no plates to delete, which is fine
                const infoToast = await this.toastController.create({
                  message: this.translate.instant('PLATES_FOR_DAY.NO_PLATES_FOUND'),
                  duration: 2000,
                  color: 'warning'
                });
                await infoToast.present();
              } else {
                // Show error message to user for other types of errors
                const errorToast = await this.toastController.create({
                  message: apiMessage(this.translate, error, 'PLATES_FOR_DAY.ALL_DELETE_FAILED'),
                  duration: 3000,
                  color: 'danger'
                });
                await errorToast.present();
              }
            } finally {
              // Attendre un court délai pour permettre au serveur de traiter la suppression
              // avant de recharger les données
              setTimeout(() => {
                // Force a complete refresh of the page to ensure UI is completely up-to-date
                // This ensures that the UI reflects the current server state immediately
                window.location.reload();
              }, 1000); // Attendre 1 seconde pour permettre au serveur de traiter la suppression
            }
          },
        },
      ],
    });

    await alert.present();
  }

  // Method to check if there are any plates for the day
  public hasAnyPlates(): boolean {
    return this.breakfastPlates.length > 0 ||
           this.lunchPlates.length > 0 ||
           this.dinnerPlates.length > 0;
  }

  public async generateWeekPlates() {
    const baseDate = this.selectedDate ? new Date(this.selectedDate) : new Date();
    const weekStartDate = this.getMonday(baseDate);

    try {
      await firstValueFrom(this.platesService.generateWeekPlates(weekStartDate));

      const successToast = await this.toastController.create({
        message: this.translate.instant('LANDING.GENERATE_SUCCESS'),
        duration: 2000,
        color: 'success'
      });
      await successToast.present();

      if (this.selectedDate) {
        this.listPlatesForTargetedDate(this.selectedDate);
      }
    } catch (error) {
      const errorToast = await this.toastController.create({
        message: apiMessage(this.translate, error, 'LANDING.GENERATE_FAILED'),
        duration: 3000,
        color: 'danger'
      });
      await errorToast.present();
    }
  }

  private getMonday(date: Date): string {
    const result = new Date(date);
    const day = result.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    result.setDate(result.getDate() + diff);
    return result.toISOString().split('T')[0];
  }

  goBack() {
    // Navigate back to the landing page
    this.router.navigate(['/landing']).then();
  }
}
