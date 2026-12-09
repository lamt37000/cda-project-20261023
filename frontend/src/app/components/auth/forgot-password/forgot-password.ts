import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';

@Component({
  selector: 'app-forgot-password',
  imports: [RouterLink, HlmButton, LogoKinetik],
  templateUrl: './forgot-password.html',
  host: { class: 'block' },
})
export class ForgotPassword {}
