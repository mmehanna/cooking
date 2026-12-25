import { fakeAsync, flush, tick } from '@angular/core/testing';
import { SimpleChange } from '@angular/core';
import { NavigationEnd } from '@angular/router';
import { Subject } from 'rxjs';
import { MascotGuideComponent } from './mascot-guide.component';

describe('MascotGuideComponent', () => {
  const userId = 'new-user';
  const storageKey = `atepla.guided-tour.completed.v2.${userId}`;
  let component: MascotGuideComponent;
  let currentUrl: string;
  let routerEvents: Subject<NavigationEnd>;
  let router: any;
  let plateService: any;
  let menuController: any;

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    currentUrl = '/landing';
    routerEvents = new Subject<NavigationEnd>();
    router = {
      get url() {
        return currentUrl;
      },
      events: routerEvents.asObservable(),
      navigateByUrl: jasmine.createSpy('navigateByUrl').and.callFake((url: string) => {
        currentUrl = url;
        routerEvents.next(new NavigationEnd(1, url, url));
        return Promise.resolve(true);
      }),
    };
    plateService = { date: '' };
    menuController = {
      open: jasmine.createSpy('open').and.resolveTo(true),
      close: jasmine.createSpy('close').and.resolveTo(true),
    };
    component = new MascotGuideComponent(router, plateService, menuController, {
      run: (work: () => void) => work(),
    } as any);
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
    localStorage.removeItem(storageKey);
  });

  function assignUser(): void {
    component.userId = userId;
    component.ngOnChanges({ userId: new SimpleChange(null, userId, true) });
  }

  it('opens the introduction automatically for a new user', fakeAsync(() => {
    assignUser();
    tick();

    expect(component.isOpen).toBeTrue();
    expect(component.isTourActive).toBeFalse();
    expect(component.stepIndex).toBe(0);
  }));

  it('starts by navigating to the real Manage Plates page', fakeAsync(() => {
    assignUser();
    tick();

    component.next();
    flush();

    expect(component.stepIndex).toBe(1);
    expect(component.isMenuStep).toBeTrue();
    expect(menuController.open).toHaveBeenCalled();

    component.next();
    flush();

    expect(component.isTourActive).toBeTrue();
    expect(component.isMenuStep).toBeFalse();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/manage-plates');
  }));

  it('walks through every page without saving the plate selection', fakeAsync(() => {
    assignUser();
    tick();

    const expectedRoutes = ['/manage-plates', '/landing', '/choose-plate', '/landing', '/grocery-list'];
    let clicks = 0;
    while (component.isOpen && clicks < 20) {
      component.next();
      clicks++;
    }
    flush();

    expect(clicks).toBe(11);

    expect(component.stepIndex).toBe(component.steps.length - 1);
    expect(component.isOpen).toBeFalse();
    expect(localStorage.getItem(storageKey)).toBe('true');
    expect(plateService.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const route of expectedRoutes) {
      expect(router.navigateByUrl).toHaveBeenCalledWith(route);
    }
  }));

  it('opens groceries directly and shows the finish action', fakeAsync(() => {
    assignUser();
    component.jumpTo(7);
    flush();
    expect(currentUrl).toBe('/grocery-list');
    expect(component.isMenuStep).toBeFalse();
    expect(component.isLastStep).toBeTrue();
    component.next();
    flush();
    expect(component.isOpen).toBeFalse();
  }));

  it('closes the menu when returning to the introduction', fakeAsync(() => {
    assignUser();
    component.next();
    component.previous();
    flush();
    expect(menuController.close).toHaveBeenCalled();
    expect(component.isTourActive).toBeFalse();
  }));

  it('supports going back to the previous real page', fakeAsync(() => {
    assignUser();
    tick();
    component.next();
    component.next();

    component.next();
    expect(component.isMenuStep).toBeTrue();
    component.previous();
    flush();

    expect(component.stepIndex).toBe(1);
    expect(currentUrl).toBe('/manage-plates');
  }));

  it('pauses after manual navigation and resumes the current step', fakeAsync(() => {
    assignUser();
    tick();
    component.next();

    currentUrl = '/settings';
    routerEvents.next(new NavigationEnd(2, currentUrl, currentUrl));
    expect(component.isOpen).toBeFalse();
    expect(component.isTourActive).toBeTrue();

    component.open();
    flush();

    expect(component.isOpen).toBeTrue();
    expect(component.stepIndex).toBe(1);
    expect(currentUrl).toBe('/manage-plates');
  }));

  it('does not reopen automatically after completion', fakeAsync(() => {
    localStorage.setItem(storageKey, 'true');

    assignUser();
    tick();

    expect(component.isOpen).toBeFalse();
  }));

  it('does not open before receiving a user id', () => {
    component.userId = null;
    component.ngOnChanges({ userId: new SimpleChange(undefined, null, true) });

    expect(component.isOpen).toBeFalse();
  });
});
