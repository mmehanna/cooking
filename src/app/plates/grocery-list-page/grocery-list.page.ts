import { apiMessage } from '../../shared/api-error';
import { localDateKey } from '../../shared/local-date-key';
import { Component, OnInit } from '@angular/core';
import { GroceryListClient } from '../../_clients/grocery-list.client';
import { AlertController, ToastController } from '@ionic/angular';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-grocery-list',
  templateUrl: './grocery-list.page.html',
  styleUrls: ['./grocery-list.page.scss'],
})
export class GroceryListPage implements OnInit {
  manualItems: any[] = [];
  weekStartDate: string;
  get weekLabel(): string {
    return this.weekStartDate ? new Date(this.weekStartDate + 'T00:00:00')
      .toLocaleDateString(this.translate.currentLang || 'en', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }
  minWeekStartDate: string;
  maxWeekStartDate: string;
  loading = false;
  newItemName = '';
  newItemQty = '';
  newItemQtyUnit = '';
  showDetails = false;

  chefItems: any[] = [];
  chefName = '';
  isCurrentUserChef = false;
  viewMode: 'member' | 'chef' = 'chef';

  constructor(
    private groceryListClient: GroceryListClient,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);

    this.minWeekStartDate = this.getMonday(new Date());
    this.maxWeekStartDate = this.getMonday(maxDate);
    this.weekStartDate = this.getMonday(new Date());
    this.loadManualItems();
  }

  private getMonday(date: Date): string {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return localDateKey(d);
  }


  private loadManualItems() {
    this.loading = true;
    this.groceryListClient.getManualItems(this.weekStartDate).subscribe({
      next: (items) => {
        this.manualItems = items;
      },
      error: () => {
        this.manualItems = [];
        this.loadChefItems();
      },
      complete: () => {
        this.loadChefItems();
      }
    });
  }

  private loadChefItems() {
    this.groceryListClient.getChefGroceryList(this.weekStartDate).subscribe({
      next: (data) => {
        this.chefItems = data.items;
        this.chefName = data.chefName;
        this.isCurrentUserChef = data.isCurrentUserChef;
      },
      error: () => {
        this.chefItems = [];
        this.loading = false;
        this.chefName = '';
        this.isCurrentUserChef = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  public onWeekChange(direction: 'prev' | 'next') {
    const d = new Date(`${this.weekStartDate}T00:00:00`);
    d.setDate(d.getDate() + (direction === 'next' ? 7 : -7));
    const nextWeekStartDate = localDateKey(d);

    if (nextWeekStartDate < this.minWeekStartDate || nextWeekStartDate > this.maxWeekStartDate) {
      return;
    }

    this.weekStartDate = nextWeekStartDate;
    this.loadManualItems();
  }

  public get canGoPreviousWeek(): boolean {
    return this.weekStartDate > this.minWeekStartDate;
  }

  public get canGoNextWeek(): boolean {
    return this.weekStartDate < this.maxWeekStartDate;
  }

  public getWeekdayLabel(date: string): string {
    const parsedDate = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    const lang = this.translate.currentLang || this.translate.defaultLang || 'en';
    return new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(parsedDate);
  }

  public async quickAddItem() {
    const name = this.newItemName.trim();
    if (!name) {
      const toast = await this.toastCtrl.create({
        message: this.translate.instant('GROCERY_LIST.NAME_REQUIRED'), duration: 2000, color: 'warning'
      });
      await toast.present();
      return;
    }

    this.groceryListClient.createManualItem({
      name,
      quantity: this.newItemQty || undefined,
      unit: this.newItemQtyUnit || undefined,
      weekStartDate: this.weekStartDate
    }).subscribe({
      next: () => {
        this.newItemName = '';
        this.newItemQty = '';
        this.newItemQtyUnit = '';
        this.showDetails = false;
        this.loadManualItems();
      },
      error: async (error) => {
        const toast = await this.toastCtrl.create({
          message: apiMessage(this.translate, error, 'GROCERY_LIST.ADD_FAILED'), duration: 2000, color: 'danger'
        });
        await toast.present();
      }
    });
  }


  public async deleteManualItem(item: any) {
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('GROCERY_LIST.DELETE_TITLE'),
      message: this.translate.instant('GROCERY_LIST.DELETE_CONFIRM', { name: item.name }),
      buttons: [
        { text: this.translate.instant('GROCERY_LIST.CANCEL'), role: 'cancel' },
        {
          text: this.translate.instant('GROCERY_LIST.DELETE_TITLE'),
          handler: () => {
            this.groceryListClient.deleteManualItem(item.id).subscribe({
              next: () => this.loadManualItems(),
              error: async (error) => {
                const toast = await this.toastCtrl.create({
                  message: apiMessage(this.translate, error, 'GROCERY_LIST.DELETE_FAILED'), duration: 2000, color: 'danger'
                });
                await toast.present();
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  public toggleManualItem(item: any) {
    const newChecked = !item.checked;
    this.groceryListClient.updateManualItem(item.id, { checked: newChecked }).subscribe({
      next: () => { item.checked = newChecked; },
      error: async (error) => {
        const toast = await this.toastCtrl.create({
          message: apiMessage(this.translate, error, 'GROCERY_LIST.TOGGLE_FAILED'), duration: 2000
        });
        await toast.present();
      }
    });
  }

  public get hasManualItems(): boolean {
    return this.manualItems.length > 0;
  }

  public get hasChefItems(): boolean {
    return this.chefItems.length > 0;
  }
}
