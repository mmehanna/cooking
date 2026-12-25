import { apiMessage } from '../shared/api-error';
import {Component, OnInit} from '@angular/core';
import {PlateItemBo} from "./bos/plate-item.bo";
import {PlateService} from "./services/plate.service";
import {firstValueFrom, Subscription} from "rxjs";
import {AlertController, ModalController, ToastController} from "@ionic/angular";
import {PLateModel} from "../_clients/models/PLateModel";
import {PlateDetailsModal} from "./plate-details-modal/plate-details.modal";
import {SharePlateModalComponent} from "./share-plate-modal/share-plate-modal.component";
import {PlateClient} from "../_clients/plate.client";
import {TranslateService} from "@ngx-translate/core";

@Component({
  selector: 'app-add-plates-with-a-list-page',
  templateUrl: './plates-list.page.html',
  styleUrls: ['./plates-list.page.scss'],
})
export class PlatesListPage implements OnInit {
  public plateList: PlateItemBo[];
  private subscription$ = new Subscription();
  public isSelectionMode = false;
  public selectedPlates: Array<{ id: string; label: string }> = [];
  public searchTerm = '';

  constructor(private plateService: PlateService,
              private modalController: ModalController,
              private toastController: ToastController,
              private alertController: AlertController,
              private plateClient: PlateClient,
              private translate: TranslateService
  ) {
  }

  ngOnInit() {
    this.getPlateSubscription();
  }

  public async presentDetailEditPlateModal(plate: PlateItemBo) {
    this.plateService.editable = true;

    const modal = await this.modalController.create({
      component: PlateDetailsModal,
      componentProps: { plateForEdit: plate }
    });

    await modal.present();
    await modal.onDidDismiss();
    this.refreshPage();
  }

  refreshPage() {
    this.getPlateSubscription();
  }

  public async presentSharePlateModal(plate: PlateItemBo) {
    const modal = await this.modalController.create({
      component: SharePlateModalComponent,
      componentProps: {
        plateId: plate.id,
        plateLabel: plate.label
      }
    });

    modal.present();
  }

  // public presentDetailEditPlateModal(plate: PlateItemBo) {
  //   this.plateService.editable = true;
  //
  //   this.modalController.create({
  //     component: PlateDetailsModal,
  //     componentProps: {
  //       plateForEdit: plate
  //     }
  //   }).then(modal => {
  //     modal.present().then(r => {
  //     });
  //   })
  // }

  public async presentDetailAddPlateModal() {
    this.plateService.editable = false;

    const modal = await this.modalController.create({
      component: PlateDetailsModal
    });

    await modal.present();
    await modal.onDidDismiss();
    this.refreshPage();
  }

  public toggleSelectionMode() {
    this.isSelectionMode = !this.isSelectionMode;
    if (!this.isSelectionMode) {
      this.selectedPlates = [];
    }
  }

  public togglePlateSelection(plate: PlateItemBo) {
    const index = this.selectedPlates.findIndex(p => p.id === plate.id);
    if (index > -1) {
      this.selectedPlates.splice(index, 1);
    } else {
      this.selectedPlates.push({ id: plate.id, label: plate.label });
    }
  }

  public get filteredPlateList(): PlateItemBo[] {
    if (!this.searchTerm.trim()) {
      return this.plateList;
    }
    const term = this.searchTerm.trim().toLowerCase();
    return this.plateList.filter(plate =>
      plate.label?.toLowerCase().includes(term) ||
      (plate.category && this.mealLabel(plate.category).toLowerCase().includes(term))
    );
  }

  public isPlateSelected(plateId: string): boolean {
    return this.selectedPlates.some(p => p.id === plateId);
  }

  public getPlateInitial(label?: string): string {
    return label?.charAt(0)?.toUpperCase() || '?';
  }

  public getCategoryColorClass(category?: string): string {
    if (!category) { return 'default'; }
    const cat = category.trim().toLowerCase();
    const map: Record<string, string> = {
      'viande': 'meat',
      'meat': 'meat',
      'poulet': 'meat',
      'boeuf': 'meat',
      'porc': 'meat',
      'poisson': 'fish',
      'fish': 'fish',
      'fruits de mer': 'fish',
      'légumes': 'veg',
      'legumes': 'veg',
      'vegetables': 'veg',
      'salade': 'veg',
      'pâtes': 'pasta',
      'pates': 'pasta',
      'pasta': 'pasta',
      'riz': 'pasta',
      'rice': 'pasta',
      'soupe': 'soup',
      'soup': 'soup',
      'dessert': 'dessert',
      'sucré': 'dessert',
      'sucre': 'dessert',
      'petit-déjeuner': 'breakfast',
      'petit-dejeuner': 'breakfast',
      'breakfast': 'breakfast',
      'plat principal': 'main',
      'main': 'main',
      'entrée': 'starter',
      'entree': 'starter',
      'starter': 'starter',
    };
    return map[cat] || 'default';
  }

  public getCategoryIcon(category?: string): string {
    if (!category) { return 'restaurant-outline'; }
    const cat = category.trim().toLowerCase();
    const map: Record<string, string> = {
      'viande': 'flame-outline',
      'meat': 'flame-outline',
      'poulet': 'flame-outline',
      'poisson': 'fish-outline',
      'fish': 'fish-outline',
      'légumes': 'leaf-outline',
      'legumes': 'leaf-outline',
      'vegetables': 'leaf-outline',
      'salade': 'leaf-outline',
      'pâtes': 'bonfire-outline',
      'pates': 'bonfire-outline',
      'pasta': 'bonfire-outline',
      'riz': 'bonfire-outline',
      'soupe': 'water-outline',
      'soup': 'water-outline',
      'dessert': 'ice-cream-outline',
      'sucré': 'ice-cream-outline',
      'sucre': 'ice-cream-outline',
      'petit-déjeuner': 'sunny-outline',
      'petit-dejeuner': 'sunny-outline',
      'breakfast': 'sunny-outline',
      'plat principal': 'fast-food-outline',
      'main': 'fast-food-outline',
      'entrée': 'cafe-outline',
      'entree': 'cafe-outline',
      'starter': 'cafe-outline',
    };
    return map[cat] || 'restaurant-outline';
  }

  public async presentBatchShareModal() {
    if (this.selectedPlates.length === 0) {
      this.showToast(this.translate.instant('PLATES.PLEASE_SELECT'));
      return;
    }

    const modal = await this.modalController.create({
      component: SharePlateModalComponent,
      componentProps: {
        plates: this.selectedPlates
      }
    });

    modal.present();

    modal.onDidDismiss().then(() => {
      this.selectedPlates = [];
      this.isSelectionMode = false;
    });
  }

  public async showToast(message: string) {
    const toast = await this.toastController.create({
      message: message,
      duration: 2000
    });
    toast.present();
  }

  private readonly rules = new Map<string, Intl.PluralRules>();

  countKey(type: 'PLATE' | 'RESULT', count: number): string {
    const lang = this.translate.currentLang || 'en';
    if (!this.rules.has(lang)) this.rules.set(lang, new Intl.PluralRules(lang));
    const form = this.rules.get(lang)!.select(count);
    if (form === 'few') return 'PLATES.' + type + '_FEW';
    return 'PLATES.' + type + (form === 'one' ? '_COUNT_SINGULAR' : '_COUNT_PLURAL');
  }

  mealLabel(category: string): string {
    const meal = category.trim().toUpperCase();
    return ['BREAKFAST', 'LUNCH', 'DINNER'].includes(meal)
      ? this.translate.instant('PLATE_DETAILS.' + meal) : category;
  }

  public async deletePlate(plate: PlateItemBo) {
    const actionKey = plate.isOwner ? 'DELETE' : 'REMOVE';
    const actionLabel = this.translate.instant(`PLATES.${actionKey}`);
    const message = this.translate.instant(
      plate.isOwner ? 'PLATES.DELETE_PLATE_MESSAGE' : 'PLATES.REMOVE_PLATE_MESSAGE',
      { label: plate.label }
    );

    const alert = await this.alertController.create({
      header: this.translate.instant('PLATES.CONFIRM_ACTION', { action: actionLabel }),
      message: message,
      buttons: [
        {
          text: this.translate.instant('PLATES.CANCEL'),
          role: 'cancel',
        },
        {
          text: actionLabel,
          handler: () => {
            console.log(`Attempting to ${actionLabel.toLowerCase()} plate with ID:`, plate.id);

            // Supprimer immédiatement de l'interface utilisateur pour une meilleure UX
            const plateIndex = this.plateList.findIndex(p => p.id === plate.id);
            if (plateIndex !== -1) {
              this.plateList.splice(plateIndex, 1);
              this.plateList = [...this.plateList]; // Créer un nouvel objet tableau pour forcer la mise à jour
            }

            const deleteObservable = plate.isOwner
              ? this.plateClient.deletePlate(plate.id)
              : this.plateClient.removeSharedAccess(plate.id);

            deleteObservable.subscribe({
              next: async () => {
                console.log(`Plate ${actionLabel.toLowerCase()}d successfully from server`);
                const toast = await this.toastController.create({
                  message: this.translate.instant(plate.isOwner ? 'PLATES.DELETE_SUCCESS' : 'PLATES.REMOVE_SUCCESS'),
                  duration: 2000
                });
                await toast.present();
              },
              error: async (err: any) => {
                console.error(`Error ${actionLabel.toLowerCase()}ing plate:`, err);
                console.error('Error details:', err.error);
                console.error('Status:', err.status);
                console.error('URL:', err.url);

                const errorMessage = apiMessage(this.translate, err, plate.isOwner ? 'PLATES.DELETE_FAILED' : 'PLATES.REMOVE_FAILED');
                const toast = await this.toastController.create({
                  message: errorMessage,
                  duration: 3000
                });
                await toast.present();

                // Réactualiser la liste pour restaurer le plat en cas d'erreur
                this.getPlateSubscription();
              }
            });
          },
        },
      ],
    });

    await alert.present();
  }

  private getPlateSubscription() {
    const foodListSubscription$ = this.plateService
      .getPlates()
      .subscribe((foodList: PlateItemBo[]) => {
        this.plateList = foodList;
        console.log(foodList);
      });
    this.subscription$.add(foodListSubscription$);
  }
}
