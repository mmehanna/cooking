import {
  Component,
  ElementRef,
  HostListener,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { MenuController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { PlateService } from '../../plates/services/plate.service';

interface GuideStep {
  icon: string;
  titleKey: string;
  textKey: string;
  route?: string;
  target?: string;
  fallbackTarget?: string;
  menuLabel?: string;
  menuTarget?: string;
}

interface SpotlightPosition {
  top: number;
  left: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-mascot-guide',
  templateUrl: './mascot-guide.component.html',
  styleUrls: ['./mascot-guide.component.scss'],
})
export class MascotGuideComponent implements OnInit, OnChanges, OnDestroy {
  @Input() userId: string | null = null;
  @ViewChild('launcher') private launcher?: ElementRef<HTMLButtonElement>;
  @ViewChild('closeButton') private closeButton?: ElementRef<HTMLButtonElement>;

  launcherPosition?: { x: string; y: string };
  private drag?: { id: number; x: number; y: number; left: number; top: number };
  private dragged = false;

  readonly steps: GuideStep[] = [
    {
      icon: 'sparkles-outline',
      titleKey: 'GUIDE.STEPS.INTRO.TITLE',
      textKey: 'GUIDE.STEPS.INTRO.TEXT',
      route: '/landing',
    },
    {
      icon: 'restaurant-outline',
      titleKey: 'APP.MANAGE_PLATES',
      textKey: 'GUIDE.STEPS.PLATES.TEXT',
      route: '/manage-plates',
      target: '.empty-state__btn',
      fallbackTarget: '.add-fab',
      menuLabel: 'APP.MANAGE_PLATES',
      menuTarget: '.menu-item[routerLink="/manage-plates"]',
    },
    {
      icon: 'create-outline',
      titleKey: 'GUIDE.STEPS.PLANNING.TITLE',
      textKey: 'GUIDE.STEPS.PLANNING.TEXT',
      route: '/landing',
      target: '.mode-btn--edit',
      menuLabel: 'APP.HOME',
      menuTarget: '.menu-item[routerLink="/landing"]',
    },
    {
      icon: 'calendar-outline',
      titleKey: 'GUIDE.STEPS.DAY.TITLE',
      textKey: 'GUIDE.STEPS.DAY.TEXT',
      route: '/landing',
      target: '.edit-btn',
    },
    {
      icon: 'checkbox-outline',
      titleKey: 'GUIDE.STEPS.SELECTION.TITLE',
      textKey: 'GUIDE.STEPS.SELECTION.TEXT',
      route: '/choose-plate',
      target: '.plate-list .plate-card',
      fallbackTarget: '.selection-summary',
    },
    {
      icon: 'checkmark-circle-outline',
      titleKey: 'GUIDE.STEPS.SAVE.TITLE',
      textKey: 'GUIDE.STEPS.SAVE.TEXT',
      route: '/choose-plate',
      target: '.bottom-action ion-button',
    },
    {
      icon: 'share-social-outline',
      titleKey: 'GUIDE.STEPS.PUBLISH.TITLE',
      textKey: 'GUIDE.STEPS.PUBLISH.TEXT',
      route: '/landing',
      target: '.publish-controls',
      fallbackTarget: '.view-mode-segment',
    },
    {
      icon: 'cart-outline',
      titleKey: 'APP.GROCERY_LIST',
      textKey: 'GUIDE.STEPS.GROCERY.TEXT',
      route: '/grocery-list',
      target: '.quick-add-shell',
      fallbackTarget: '.grocery-content',
      menuLabel: 'APP.GROCERY_LIST',
      menuTarget: '.menu-item[routerLink="/grocery-list"]',
    },
  ];

  readonly topics = [1, 2, 7];
  isOpen = false;
  isTourActive = false;
  isMenuStep = false;
  stepIndex = 0;
  spotlight: SpotlightPosition | null = null;
  dialogPlacement: 'top' | 'bottom' = 'bottom';

  private checkedUserId: string | null = null;
  private routerSubscription?: Subscription;
  private highlightTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private router: Router,
    private plateService: PlateService,
    private menuController: MenuController,
    private zone: NgZone
  ) {}

  get currentStep(): GuideStep {
    return this.steps[this.stepIndex];
  }

  get isLastStep(): boolean {
    return this.stepIndex === this.steps.length - 1;
  }

  ngOnInit(): void {
    this.routerSubscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.onNavigationEnd());
  }

  ngOnChanges(changes: SimpleChanges): void {
    const userId = changes['userId']?.currentValue as string | null;
    if (!userId || userId === this.checkedUserId) {
      return;
    }

    this.checkedUserId = userId;
    if (!this.hasCompletedGuide(userId)) {
      this.open();
    }
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
    }
  }

  startDrag(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0 || this.drag) return;
    const button = event.currentTarget as HTMLButtonElement;
    const { left, top } = button.getBoundingClientRect();
    button.setPointerCapture(event.pointerId);
    this.dragged = false;
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top };
  }

  moveLauncher(event: PointerEvent): void {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    const dx = event.clientX - this.drag.x;
    const dy = event.clientY - this.drag.y;
    if (!this.dragged && Math.hypot(dx, dy) < 7) return;
    this.dragged = true;
    const { left, top } = this.drag;
    this.zone.run(() => {
      this.launcherPosition = {
        x: ((left + dx) / window.innerWidth) * 100 + '%',
        y: ((top + dy) / window.innerHeight) * 100 + '%',
      };
    });
  }

  endDrag(event: PointerEvent): void {
    if (this.drag?.id !== event.pointerId) return;
    this.drag = undefined;
    if (event.type === 'pointerup' && event.pointerType === 'touch' && !this.dragged) {
      this.zone.run(() => this.open());
    }
  }

  activateLauncher(event: MouseEvent): void {
    // A pointer release after dragging can also dispatch a click. Keyboard clicks have detail 0.
    if (!this.isOpen && (!this.dragged || event.detail === 0)) this.open();
    this.dragged = false;
  }

  open(): void {
    this.isOpen = true;
    if (this.isTourActive) {
      this.goToStep(this.stepIndex, false);
      return;
    }

    this.stepIndex = 0;
    this.spotlight = null;
    setTimeout(() => this.closeButton?.nativeElement.focus());
  }

  jumpTo(index: number): void {
    this.goToStep(index, false);
  }

  trapFocus(event: Event): void {
    if (!(event instanceof KeyboardEvent)) return;
    const buttons = (event.currentTarget as HTMLElement).querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  next(): void {
    if (this.isMenuStep) {
      this.followMenuLink();
      return;
    }

    if (this.isLastStep) {
      this.dismiss();
      return;
    }

    if (this.stepIndex === 2) {
      this.findVisibleElement('.mode-btn--edit')?.click();
    }

    if (this.stepIndex === 3) {
      this.openChoosePlate();
      return;
    }

    this.goToStep(this.stepIndex + 1);
  }

  previous(): void {
    if (this.isMenuStep) {
      void this.menuController.close();
    }
    if (this.stepIndex > 0) {
      this.goToStep(this.stepIndex - 1, false);
    }
  }

  dismiss(): void {
    if (this.checkedUserId) {
      this.markGuideCompleted(this.checkedUserId);
    }
    this.isOpen = false;
    this.isTourActive = false;
    this.isMenuStep = false;
    this.spotlight = null;
    void this.menuController.close();
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
    }
    setTimeout(() => this.launcher?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.dismiss();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.isOpen && this.isTourActive) {
      this.scheduleHighlight();
    }
  }

  private goToStep(index: number, showMenu = true): void {
    clearTimeout(this.highlightTimer);
    this.stepIndex = index;
    this.isTourActive = index > 0;
    this.isMenuStep = showMenu && !!this.currentStep.menuTarget;
    this.isOpen = true;
    this.spotlight = null;
    this.dialogPlacement = 'bottom';

    if (this.isMenuStep) {
      this.presentCurrentStep();
      return;
    }

    const route = this.currentStep.route;
    if (route && this.currentPath() !== route) {
      void this.router.navigateByUrl(route);
      return;
    }
    this.presentCurrentStep();
  }

  private followMenuLink(): void {
    const link = this.findVisibleElement(this.currentStep.menuTarget);
    const route = this.currentStep.route;
    this.isMenuStep = false;
    this.spotlight = null;
    void this.menuController.close();

    if (route === this.currentPath()) {
      this.presentCurrentStep();
    } else if (link) {
      link.click();
    } else if (route) {
      void this.router.navigateByUrl(route);
    }
  }

  private openChoosePlate(): void {
    this.stepIndex = 4;
    this.isTourActive = true;
    this.spotlight = null;

    const editButton = this.findVisibleElement('.edit-btn');
    if (editButton) {
      editButton.click();
      return;
    }

    this.plateService.date = new Date().toISOString().split('T')[0];
    void this.router.navigateByUrl('/choose-plate');
  }

  private onNavigationEnd(): void {
    if (!this.isTourActive) {
      return;
    }

    if (this.currentPath() === this.currentStep.route) {
      this.isMenuStep = false;
      void this.menuController.close();
      this.isOpen = true;
      this.presentCurrentStep();
      return;
    }

    this.isOpen = false;
    this.spotlight = null;
    void this.menuController.close();
  }

  private presentCurrentStep(): void {
    if (this.isMenuStep) {
      void this.menuController.open().then(() => this.scheduleHighlight());
      return;
    }

    this.scheduleHighlight();
  }

  private scheduleHighlight(attempt = 0): void {
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
    }
    this.spotlight = null;
    this.highlightTimer = setTimeout(
      () => {
        if (!this.isOpen || !this.isTourActive) return;
        if (!this.isMenuStep && [2, 3].includes(this.stepIndex)) {
          const mode = this.stepIndex === 2 ? 'view' : 'edit';
          this.findVisibleElement('.mode-btn--' + mode)?.click();
        }
        const target = this.findVisibleElement(
          this.isMenuStep ? this.currentStep.menuTarget : this.currentStep.target
        );
        const fallback = this.findVisibleElement(
          this.isMenuStep ? undefined : this.currentStep.fallbackTarget
        );
        const element = target || fallback;
        if (!element && attempt < 5) {
          this.scheduleHighlight(attempt + 1);
          return;
        }
        if (!element) {
          return;
        }

        if (!this.isFixedOrSticky(element)) {
          element.scrollIntoView({ block: 'center', behavior: 'auto' });
        }
        requestAnimationFrame(() => this.positionSpotlight(element));
      },
      attempt ? 150 : 360
    );
  }

  private positionSpotlight(element: HTMLElement): void {
    if (!this.isOpen || !this.isTourActive) {
      return;
    }

    const rect = element.getBoundingClientRect();
    const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const padding = 7;
    const width = Math.min(rect.width + padding * 2, viewportWidth - 16);
    const height = Math.min(rect.height + padding * 2, viewportHeight - 16);
    const left = Math.min(Math.max(8, rect.left - padding), viewportWidth - width - 8);
    const top = Math.min(Math.max(8, rect.top - padding), viewportHeight - height - 8);

    this.zone.run(() => {
      this.spotlight = { top, left, width, height };
      this.dialogPlacement = rect.top > viewportHeight * 0.45 ? 'top' : 'bottom';
    });
  }

  private isFixedOrSticky(element: HTMLElement): boolean {
    let current: HTMLElement | null = element;
    while (current) {
      const position = getComputedStyle(current).position;
      if (position === 'fixed' || position === 'sticky') {
        return true;
      }
      current = current.parentElement;
    }
    return false;
  }

  private findVisibleElement(selector?: string): HTMLElement | null {
    if (!selector) {
      return null;
    }

    return (
      Array.from(document.querySelectorAll<HTMLElement>(selector)).find((element) => {
        const rect = element.getBoundingClientRect();
        return !element.closest('.ion-page-hidden') && rect.width > 0 && rect.height > 0;
      }) || null
    );
  }

  private currentPath(): string {
    return this.router.url.split('?')[0];
  }

  private storageKey(userId: string): string {
    return `atepla.guided-tour.completed.v2.${userId}`;
  }

  private hasCompletedGuide(userId: string): boolean {
    try {
      return localStorage.getItem(this.storageKey(userId)) === 'true';
    } catch {
      return false;
    }
  }

  private markGuideCompleted(userId: string): void {
    try {
      localStorage.setItem(this.storageKey(userId), 'true');
    } catch {
      // The guide still works when storage is unavailable.
    }
  }
}
