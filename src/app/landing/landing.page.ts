import {Component, OnInit, OnDestroy} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {PlateService} from "../plates/services/plate.service";
import {AuthService} from "../plates/services/auth.service";
import {UserService} from "../settings/services/user.service";
import {FamilyClient} from "../_clients/family.client";
import {UserProfileModel} from "../_clients/models/UserProfileModel";
import {FamilyWeekPlatesModel} from "../_clients/models/FamilyWeekPlatesModel";
import {FamilyModel} from "../_clients/models/FamilyModel";
import {firstValueFrom, lastValueFrom, Subscription, take} from "rxjs";
import {PLateForWeekModel, PlateForWeekEntry} from "../_clients/models/PLateForWeekModel";
import {AlertController, ToastController} from "@ionic/angular";
import {Router} from "@angular/router";
import {TranslateService} from "@ngx-translate/core";

@Component({
  selector: 'app-landing',
  templateUrl: './landing.page.html',
  styleUrls: ['./landing.page.scss'],
})
export class LandingPage implements OnInit, OnDestroy {
  plateForWeek: PLateForWeekModel[] = [];
  mode: 'view' | 'edit' = 'view';
  weekStartDate = '';
  private touchStartX: number | null = null;
  private readonly swipeThreshold = 50;
  private refreshSubscription?: Subscription;
  userEmail: string | null = null;
  userProfile: UserProfileModel | null = null;
  private readonly mealTypeOrder: Record<string, number> = {
    breakfast: 0,
    lunch: 1,
    dinner: 2
  };

  viewMode: 'my' | 'chef' = 'my';
  chefPlateForWeek: PLateForWeekModel[] = [];
  hasFamily = false;
  chefFamilies: FamilyModel[] = [];
  selectedChefFamilyId: string | null = null;
  chefName = '';
  isChef = false;
  weekPublished = false;
  weekPublishLoading = false;

  constructor(private plateService: PlateService,
              private authService: AuthService,
              private userService: UserService,
              private familyClient: FamilyClient,
              private alertController: AlertController,
              private toastController: ToastController,
              private router: Router,
              private translate: TranslateService) {
  }


  async ngOnInit() {
    this.userEmail = this.authService.getUserEmail();
    this.userService.profile$.subscribe(profile => {
      this.userProfile = profile;
    });
    try {
      const profile = await lastValueFrom(this.userService.loadProfile().pipe(take(1)));
      this.userProfile = profile;
    } catch (error) {
      // Profile not available (e.g. not authenticated)
    }
    this.weekStartDate = this.getMonday(new Date());
    await this.loadPlatesForWeek();
    await this.checkFamilyMembership();

    // Écouter les changements de liste de plats pour rafraîchir automatiquement
    this.refreshSubscription = this.plateService.plateListTrigger$.subscribe(async () => {
      if (this.viewMode === 'my') {
        await this.loadPlatesForWeek();
      } else {
        await this.loadChefPlatesForWeek();
      }
    });
  }

  async checkFamilyMembership() {
    try {
      const families = await lastValueFrom(this.familyClient.getUserFamilies());
      this.chefFamilies = families || [];
      this.hasFamily = this.chefFamilies.length > 0;
      console.log('[Landing] Family check:', this.hasFamily, families);

      if (!this.hasFamily) {
        this.selectedChefFamilyId = null;
        this.chefName = '';
        this.isChef = false;
        this.chefPlateForWeek = [];
        return;
      }

      const currentUserId = this.authService.getUserId();
      this.isChef = !!currentUserId && this.chefFamilies.some(family => family.ownerUserId === currentUserId);
      const selectedFamilyId = this.selectedChefFamilyId && this.chefFamilies.some(family => family.id === this.selectedChefFamilyId)
        ? this.selectedChefFamilyId
        : this.chefFamilies[0].id;
      this.setSelectedChef(selectedFamilyId);
      await this.loadChefPlatesForWeek();
      if (this.isChef) {
        await this.loadWeekPublishStatus();
      }
    } catch (error: any) {
      this.hasFamily = false;
      this.chefFamilies = [];
      this.selectedChefFamilyId = null;
      console.error('[Landing] Error checking family membership:', error);
    }
  }

  async selectChef(familyId: string): Promise<void> {
    if (familyId === this.selectedChefFamilyId || !this.chefFamilies.some(family => family.id === familyId)) {
      return;
    }

    this.setSelectedChef(familyId);
    this.chefPlateForWeek = [];
    await this.loadChefPlatesForWeek();
  }

  private setSelectedChef(familyId: string): void {
    const selectedFamily = this.chefFamilies.find(family => family.id === familyId);
    if (!selectedFamily) {
      return;
    }

    this.selectedChefFamilyId = selectedFamily.id;
    this.chefName = selectedFamily.owner?.name || selectedFamily.owner?.email || selectedFamily.name;
  }

  async loadWeekPublishStatus() {
    try {
      const status = await lastValueFrom(this.familyClient.getWeekPublishStatus(this.weekStartDate));
      this.weekPublished = status.isPublished;
    } catch (error) {
      console.error('[Landing] Error loading publish status:', error);
      this.weekPublished = false;
    }
  }

  async publishWeek() {
    this.weekPublishLoading = true;
    try {
      await lastValueFrom(this.familyClient.publishWeek(this.weekStartDate));
      this.weekPublished = true;
      const toast = await this.toastController.create({
        message: 'Week published successfully! Family members can now see your plates.',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error) {
      console.error('[Landing] Error publishing week:', error);
      const toast = await this.toastController.create({
        message: 'Failed to publish week. Please try again.',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.weekPublishLoading = false;
    }
  }

  async unpublishWeek() {
    this.weekPublishLoading = true;
    try {
      await lastValueFrom(this.familyClient.unpublishWeek(this.weekStartDate));
      this.weekPublished = false;
      const toast = await this.toastController.create({
        message: 'Week unpublished. Family members will no longer see these plates.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    } catch (error) {
      console.error('[Landing] Error unpublishing week:', error);
      const toast = await this.toastController.create({
        message: 'Failed to unpublish week. Please try again.',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.weekPublishLoading = false;
    }
  }

  async loadPlatesForWeek() {
    try {
      const platesForWeek = await lastValueFrom(await this.plateService.getPlatesForWeek(this.weekStartDate));
      this.plateForWeek = platesForWeek.map((day) => ({
        ...day,
        plates: [...day.plates].sort((a, b) => this.getMealTypeOrder(a.mealType) - this.getMealTypeOrder(b.mealType))
      }));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.authService.logout();
        return;
      }
      console.error('Error fetching plates:', error);
    }
  }

  async loadChefPlatesForWeek() {
    if (!this.selectedChefFamilyId) {
      this.chefPlateForWeek = [];
      return;
    }

    try {
      const data = await lastValueFrom(this.familyClient.getFamilyWeekPlates(this.selectedChefFamilyId, this.weekStartDate));
      console.log('[Landing] Chef plates loaded:', data);
      if (data.members && data.members.length > 0) {
        const memberDates = data.members[0].dates;
        this.chefPlateForWeek = memberDates.map((day) => ({
          date: day.date,
          plates: [...day.plates].sort((a: any, b: any) => this.getMealTypeOrder(a.mealType) - this.getMealTypeOrder(b.mealType))
        }));
      } else {
        this.chefPlateForWeek = [];
      }
    } catch (error: any) {
      console.error('[Landing] Error fetching chef plates:', error.status, error.message, error);
      // Do not hide the toggle on transient errors; chef plates just won't load
    }
  }

  async refreshPlates(event?: any) {
    await this.loadPlatesForWeek();
    if (event) {
      event.target.complete();
    }
  }

  public isCurrentOrFutureWeek(): boolean {
    const today = new Date();
    const currentMonday = this.getMonday(today);
    return this.weekStartDate >= currentMonday;
  }

  public async autoGenerateWeek() {
    const alert = await this.alertController.create({
      header: this.translate.instant('LANDING.CONFIRM_GENERATE_TITLE'),
      message: this.translate.instant('LANDING.CONFIRM_GENERATE_MESSAGE'),
      buttons: [
        {
          text: this.translate.instant('LANDING.CANCEL'),
          role: 'cancel'
        },
        {
          text: this.translate.instant('LANDING.CONFIRM'),
          handler: async () => {
            try {
              await firstValueFrom(this.plateService.generateWeekPlates(this.weekStartDate));

              // Supprimer les plats des jours antérieurs à aujourd'hui dans la semaine courante
              await this.clearPastDaysInCurrentWeek();

              await this.loadPlatesForWeek();

              const toast = await this.toastController.create({
                message: this.translateOrFallback(
                  'LANDING.GENERATE_SUCCESS',
                  'Les plats de la semaine ont ete generes avec succes',
                  'Weekly plates generated successfully'
                ),
                duration: 2000,
                color: 'success'
              });
              await toast.present();
            } catch (error) {
              const toast = await this.toastController.create({
                message: this.translateOrFallback(
                  'LANDING.GENERATE_FAILED',
                  'Echec de la generation des plats de la semaine',
                  'Failed to generate weekly plates'
                ),
                duration: 3000,
                color: 'danger'
              });
              await toast.present();
            }
          }
        }
      ]
    });

    await alert.present();
  }

  private async clearPastDaysInCurrentWeek(): Promise<void> {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const currentMonday = this.getMonday(today);

    // Ne faire que pour la semaine courante
    if (this.weekStartDate !== currentMonday) {
      return;
    }

    // Construire les dates du lundi à hier
    const start = this.parseDate(this.weekStartDate);
    if (!start) {
      return;
    }

    const promises: Promise<any>[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      if (dateStr < todayStr) {
        promises.push(firstValueFrom(this.plateService.deletePlateForDay(dateStr)));
      }
    }

    if (promises.length > 0) {
      await Promise.all(promises);
    }
  }

  public async editDayMenu(date: string) {
    this.plateService.date = date;
    await this.router.navigate(['/choose-plate']);
  }

  public async openPlateDetails(plateId: string) {
    await this.router.navigate(['/choose-plate/plate-details-page', plateId]);
  }

  public onTouchStart(event: TouchEvent) {
    this.touchStartX = event.changedTouches[0]?.clientX ?? null;
  }

  public async onTouchEnd(event: TouchEvent) {
    if (this.touchStartX === null) {
      return;
    }

    const touchEndX = event.changedTouches[0]?.clientX ?? this.touchStartX;
    const deltaX = touchEndX - this.touchStartX;
    this.touchStartX = null;

    if (Math.abs(deltaX) < this.swipeThreshold) {
      return;
    }

    if (deltaX < 0) {
      await this.changeWeek(7);
      return;
    }

    await this.changeWeek(-7);
  }

  private getMonday(date: Date): string {
    const result = new Date(date);
    const day = result.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    result.setDate(result.getDate() + diff);
    return result.toISOString().split('T')[0];
  }

  ngOnDestroy() {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

  private getMealTypeOrder(mealType: string): number {
    const normalizedMealType = mealType?.trim()?.toLowerCase();
    return this.mealTypeOrder[normalizedMealType] ?? Number.MAX_SAFE_INTEGER;
  }

  private parseDate(date: string): Date | null {
    if (!date) {
      return null;
    }

    const parsedDate = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  public getWeekdayLabel(date: string): string {
    const lang = this.translate.currentLang || this.translate.defaultLang || 'en';
    const parsedDate = this.parseDate(date);
    if (!parsedDate) {
      return '';
    }

    return new Intl.DateTimeFormat(lang, {weekday: 'long'}).format(parsedDate);
  }

  public getWeekRangeLabel(): string {
    const lang = this.translate.currentLang || this.translate.defaultLang || 'en';
    const start = this.parseDate(this.weekStartDate);
    if (!start) {
      return '';
    }

    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const formatter = new Intl.DateTimeFormat(lang, {month: 'short', day: 'numeric'});
    return `${formatter.format(start)} - ${formatter.format(end)}`;
  }

  public getGreetingIcon(): string {
    const hour = new Date().getHours();
    if (hour < 6) return '🌙';
    if (hour < 12) return '☀️';
    if (hour < 14) return '🍽️';
    if (hour < 18) return '☕';
    if (hour < 22) return '🍷';
    return '🌙';
  }

  public getGreetingLabel(): string {
    const hour = new Date().getHours();
    const lang = (this.translate.currentLang || this.translate.defaultLang || 'en').toLowerCase();
    const isFr = lang.startsWith('fr');

    if (hour < 6) return isFr ? 'Bonne nuit' : 'Good night';
    if (hour < 12) return isFr ? 'Bonjour' : 'Good morning';
    if (hour < 14) return isFr ? 'Bon appétit' : 'Enjoy your meal';
    if (hour < 18) return isFr ? 'Bon après-midi' : 'Good afternoon';
    if (hour < 22) return isFr ? 'Bonsoir' : 'Good evening';
    return isFr ? 'Bonne nuit' : 'Good night';
  }

  public getMealEmoji(mealType: string): string {
    const key = mealType?.trim()?.toLowerCase();
    if (key === 'breakfast') return '🍳';
    if (key === 'lunch') return '🥗';
    if (key === 'dinner') return '🍽️';
    return '🍴';
  }

  public getDayImage(date: string): string {
    const parsed = this.parseDate(date);
    if (!parsed) return '';
    const day = parsed.getDay();
    const images: Record<number, string> = {
      0: 'sunday.jpg',
      1: 'monday.jpg',
      2: 'tuesday.jpg',
      3: 'wednesday.jpg',
      4: 'thursday.jpg',
      5: 'friday.jpg',
      6: 'saturday.jpg'
    };
    return `url('/assets/images/landing/${images[day]}')`;
  }

  public isToday(date: string): boolean {
    const today = new Date();
    const parsed = this.parseDate(date);
    if (!parsed) return false;
    return today.toISOString().split('T')[0] === date;
  }

  public isPastDay(date: string): boolean {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    return date < todayStr;
  }

  public isCurrentWeek(): boolean {
    const today = new Date();
    const currentMonday = this.getMonday(today);
    return this.weekStartDate === currentMonday;
  }

  public isFutureWeek(): boolean {
    const today = new Date();
    const currentMonday = this.getMonday(today);
    return this.weekStartDate > currentMonday;
  }

  public isPastWeek(): boolean {
    const today = new Date();
    const currentMonday = this.getMonday(today);
    return this.weekStartDate < currentMonday;
  }

  public getPastWeekRelativeLabel(): string {
    const today = new Date();
    const currentMonday = this.parseDate(this.getMonday(today));
    const targetMonday = this.parseDate(this.weekStartDate);
    if (!currentMonday || !targetMonday) return '';

    const diffTime = currentMonday.getTime() - targetMonday.getTime();
    const diffWeeks = Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));

    if (diffWeeks === 1) {
      return this.translateOrFallback('LANDING.LAST_WEEK', 'Semaine dernière', 'Last week');
    }
    const frLabel = `Il y a ${diffWeeks} semaines`;
    const enLabel = `${diffWeeks} weeks ago`;
    return this.translateOrFallback('LANDING.N_WEEKS_AGO', frLabel, enLabel).replace('{{n}}', String(diffWeeks));
  }

  public getWeekRelativeLabel(): string {
    const today = new Date();
    const currentMonday = this.parseDate(this.getMonday(today));
    const targetMonday = this.parseDate(this.weekStartDate);
    if (!currentMonday || !targetMonday) return '';

    const diffTime = targetMonday.getTime() - currentMonday.getTime();
    const diffWeeks = Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));

    if (diffWeeks <= 0) {
      return this.translateOrFallback('LANDING.THIS_WEEK', 'Cette semaine', 'This week');
    }
    if (diffWeeks === 1) {
      return this.translateOrFallback('LANDING.NEXT_WEEK', 'La semaine prochaine', 'Next week');
    }
    const frLabel = `Dans ${diffWeeks} semaines`;
    const enLabel = `In ${diffWeeks} weeks`;
    return this.translateOrFallback('LANDING.IN_N_WEEKS', frLabel, enLabel).replace('{{n}}', String(diffWeeks));
  }

  public getDayNumber(date: string): string {
    const parsed = this.parseDate(date);
    if (!parsed) return '';
    return String(parsed.getDate()).padStart(2, '0');
  }

  public getMealTypeLabel(plate: PlateForWeekEntry): string {
    const key = plate.mealType?.trim()?.toLowerCase();
    if (key === 'breakfast') {
      return this.translate.instant('CHOOSE_PLATE.BREAKFAST');
    }
    if (key === 'lunch') {
      return this.translate.instant('CHOOSE_PLATE.LUNCH');
    }
    if (key === 'dinner') {
      return this.translate.instant('CHOOSE_PLATE.DINNER');
    }
    return plate.mealType;
  }

  private translateOrFallback(key: string, frFallback: string, enFallback: string): string {
    const translated = this.translate.instant(key);
    if (translated && translated !== key) {
      return translated;
    }
    const lang = (this.translate.currentLang || this.translate.defaultLang || 'en').toLowerCase();
    return lang.startsWith('fr') ? frFallback : enFallback;
  }

  public canGoBack(): boolean {
    const today = new Date();
    const currentMonday = this.parseDate(this.getMonday(today));
    if (!currentMonday) return false;
    const minDate = new Date(currentMonday);
    minDate.setDate(minDate.getDate() - 14); // 2 semaines en arrière
    const target = this.parseDate(this.weekStartDate);
    if (!target) return false;
    const nextWeek = new Date(target);
    nextWeek.setDate(nextWeek.getDate() - 7);
    return nextWeek >= minDate;
  }

  public canGoForward(): boolean {
    const today = new Date();
    const currentMonday = this.parseDate(this.getMonday(today));
    if (!currentMonday) return false;
    const maxDate = new Date(currentMonday);
    maxDate.setMonth(maxDate.getMonth() + 3); // 3 mois en avant
    const target = this.parseDate(this.weekStartDate);
    if (!target) return false;
    const nextWeek = new Date(target);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek <= maxDate;
  }

  public async setViewMode(mode: string) {
    const newMode = mode as 'my' | 'chef';
    this.viewMode = newMode;
    if (newMode === 'chef') {
      await this.loadChefPlatesForWeek();
    } else {
      await this.loadPlatesForWeek();
    }
  }

  public async changeWeek(dayOffset: number) {
    const target = this.parseDate(this.weekStartDate) ?? new Date();
    const nextWeek = new Date(target);
    nextWeek.setDate(nextWeek.getDate() + dayOffset);

    const today = new Date();
    const currentMonday = this.parseDate(this.getMonday(today));
    if (!currentMonday) return;

    const minDate = new Date(currentMonday);
    minDate.setDate(minDate.getDate() - 14);
    const maxDate = new Date(currentMonday);
    maxDate.setMonth(maxDate.getMonth() + 3);

    const nextMonday = this.getMonday(nextWeek);
    const nextMondayDate = this.parseDate(nextMonday);
    if (!nextMondayDate) return;

    if (nextMondayDate < minDate || nextMondayDate > maxDate) {
      return;
    }

    this.weekStartDate = nextMonday;
    if (this.viewMode === 'my') {
      await this.loadPlatesForWeek();
    } else {
      await this.loadChefPlatesForWeek();
    }
    if (this.isChef) {
      await this.loadWeekPublishStatus();
    }
  }

}
