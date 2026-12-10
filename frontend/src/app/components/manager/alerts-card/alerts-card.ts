import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlertTriangle, lucideCalendar, lucideUsers } from '@ng-icons/lucide';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { AlertCategory } from '../../../models/alert.models';
import { AlertMock } from '../../../services/mock/alert-mock';

const ALERT_PRESENTATION: Record<AlertCategory, { icon: string; iconClass: string }> = {
  MAINTENANCE: {
    icon: 'lucideAlertTriangle',
    iconClass: 'bg-destructive-light text-destructive',
  },
  SUBSCRIPTION_EXPIRING: {
    icon: 'lucideCalendar',
    iconClass: 'bg-warning-light text-warning',
  },
  NEW_REGISTRATION: {
    icon: 'lucideUsers',
    iconClass: 'bg-info-light text-info',
  },
};

/** Dashboard card listing alerts from the alert mock. */
@Component({
  selector: 'app-alerts-card',
  imports: [HlmCardImports, NgIcon],
  providers: [provideIcons({ lucideAlertTriangle, lucideCalendar, lucideUsers })],
  host: { class: 'block' },
  templateUrl: './alerts-card.html',
})

export class AlertsCard {
  private readonly alertMock = inject(AlertMock);

  protected readonly alerts = computed(() =>
    this.alertMock.alerts().map((alert) => ({
      ...alert,
      ...ALERT_PRESENTATION[alert.category],
    })),
  );
}
