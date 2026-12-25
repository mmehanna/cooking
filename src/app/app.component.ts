import { Component, OnInit } from '@angular/core';
import { MenuController } from '@ionic/angular';
import { AuthService } from './plates/services/auth.service';
import { UserService } from './settings/services/user.service';
import { TranslateService } from '@ngx-translate/core';
import { UserProfileModel } from './_clients/models/UserProfileModel';

@Component({
  selector: 'app-root',
  styleUrls: ['app.component.scss'],
  templateUrl: 'app.component.html',
})
export class AppComponent implements OnInit {
  userProfile: UserProfileModel | null = null;
  guideUserId: string | null = null;

  constructor(
    private menuController: MenuController,
    private authService: AuthService,
    private userService: UserService,
    private translate: TranslateService
  ) {
    this.translate.onLangChange.subscribe(({ lang }) => {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      localStorage.setItem('atepla.language', lang);
    });
    this.loadUserLanguage();
  }

  ngOnInit() {
    this.guideUserId = this.authService.getUserId();
    this.userService.profile$.subscribe(profile => {
      this.userProfile = profile;
      if (profile?.language && profile.language !== this.translate.currentLang) {
        this.translate.use(profile.language);
      }
      this.guideUserId = profile?.id || this.guideUserId;
    });

  }

  closeMenu() {
    this.menuController.close();
  }

  logout() {
    this.guideUserId = null;
    this.authService.logout();
    this.menuController.close();
  }

  private loadUserLanguage() {
    const available = ['ar', 'de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'pl', 'pt', 'ru', 'zh'];
    const requested = localStorage.getItem('atepla.language') || navigator.language.split('-')[0];
    const fallback = available.includes(requested) ? requested : 'en';
    this.translate.use(fallback);
    if (this.authService.isAuthenticated()) {
      this.userService.loadProfile().subscribe({
        next: (profile) => {
          const lang = profile?.language || fallback;
          if (lang !== this.translate.currentLang) {
            this.translate.use(lang);
          }
          document.body.classList.toggle('dark', profile?.theme === 'dark');
        },
        error: () => {
          if (!this.translate.currentLang) {
            this.translate.use(fallback);
          }
        }
      });
    }
  }
}