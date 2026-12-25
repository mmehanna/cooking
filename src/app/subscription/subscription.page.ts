import { apiMessage } from '../shared/api-error';
import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {SubscriptionService} from './services/subscription.service';
import {SubscriptionPlanModel, UserSubscriptionModel} from '../_clients/models/SubscriptionPlanModel';
import {AlertController, ToastController} from '@ionic/angular';
import {TranslateService} from '@ngx-translate/core';
import {firstValueFrom} from 'rxjs';

@Component({
  selector: 'app-subscription',
  templateUrl: './subscription.page.html',
  styleUrls: ['./subscription.page.scss'],
})
export class SubscriptionPage implements OnInit {
  plans: SubscriptionPlanModel[] = [];
  userSubscription: UserSubscriptionModel | null = null;
  selectedPlanId: string | null = null;
  isLoading = false;

  constructor(
    private subscriptionService: SubscriptionService,
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    this.subscriptionService.getPlans().subscribe(plans => {
      this.plans = plans;
    });
    this.subscriptionService.getUserSubscription().subscribe(sub => {
      this.userSubscription = sub;
    });

    // Charger le statut de l'abonnement au démarrage
    this.subscriptionService.loadSubscriptionStatus().subscribe(sub => {
      if (sub?.status === 'active' || sub?.status === 'trialing') {
        this.toastController.create({
          message: this.translate.instant('SUBSCRIPTION.SUCCESS_MESSAGE'),
          duration: 3000,
          color: 'success'
        }).then(toast => toast.present());
      }
    });
  }

  private readonly planText: Record<string, string> = {
    "Accès de base à l'application": 'BASIC_DESC',
    'Toutes les fonctionnalités essentielles': 'PRO_DESC',
    "L'expérience complète": 'PREMIUM_DESC',
    'Gestion des repas': 'MEALS',
    'Planning hebdomadaire': 'PLANNING',
    'Listes de courses': 'GROCERIES',
    'Partage familial': 'SHARING',
    'Support prioritaire': 'SUPPORT'
  };

  priceLabel(value: string | number): string {
    return new Intl.NumberFormat(this.translate.currentLang || 'en', {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    }).format(Number(value));
  }

  localizePlan(text: string): string {
    const key = this.planText[text?.replace(/’/g, "'")];
    return typeof key === 'string' ? this.translate.instant('SUBSCRIPTION.' + key) : text;
  }

  public selectPlan(planId: string) {
    this.selectedPlanId = planId;
  }

  public async subscribeToPlan(plan: SubscriptionPlanModel) {
    this.isLoading = true;

    try {
      const result = await firstValueFrom(this.subscriptionService.createCheckoutSession(plan.id));

      if (result.url) {
        // Rediriger vers Stripe Checkout
        window.location.href = result.url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      const toast = await this.toastController.create({
        message: apiMessage(this.translate, error, 'SUBSCRIPTION.ERROR'),
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.isLoading = false;
    }
  }

  public async cancelSubscription() {
    const alert = await this.alertController.create({
      header: this.translate.instant('SUBSCRIPTION.CANCEL_CONFIRM_TITLE'),
      message: this.translate.instant('SUBSCRIPTION.CANCEL_CONFIRM_MESSAGE'),
      buttons: [
        {
          text: this.translate.instant('SUBSCRIPTION.CANCEL'),
          role: 'cancel'
        },
        {
          text: this.translate.instant('SUBSCRIPTION.CONFIRM'),
          handler: async () => {
            try {
              const result = await firstValueFrom(this.subscriptionService.cancelSubscription());
              const toast = await this.toastController.create({
                message: this.translate.instant(result.success ? 'SUBSCRIPTION.CANCELLED' : 'SUBSCRIPTION.ERROR'),
                duration: 3000,
                color: result.success ? 'success' : 'danger'
              });
              await toast.present();
            } catch (error) {
              const toast = await this.toastController.create({
                message: apiMessage(this.translate, error, 'SUBSCRIPTION.ERROR'),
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

  public get isSubscribed(): boolean {
    return this.userSubscription?.status === 'active' || this.userSubscription?.status === 'trialing';
  }

  public goBack() {
    this.router.navigate(['/landing']);
  }
}
