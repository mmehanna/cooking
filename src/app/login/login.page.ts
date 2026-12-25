import { apiErrorKey } from '../shared/api-error';
import {Component, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {Router} from "@angular/router";
import {AuthService} from "../plates/services/auth.service";
import {lastValueFrom} from "rxjs";

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit {
  loginForm: FormGroup;

  submitFailed = false;
  failureKey = 'LOGIN.FAILED';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
  }

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  public async onSubmit(): Promise<void> {
    this.submitFailed = false;
    try {
      if (this.loginForm.valid) {
        const {email, password} = this.loginForm.value;

        await lastValueFrom(this.authService.login(email, password));

        console.log("login successful");
        this.router.navigate(['landing']);
      }
    } catch (error) {
      this.failureKey = apiErrorKey(error, 'LOGIN.FAILED');
      this.submitFailed = true;
    }
  }

  public loginWithGoogle(): void {
    this.authService.loginWithGoogle();
  }

}
