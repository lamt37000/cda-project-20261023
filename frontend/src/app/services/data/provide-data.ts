import { provideHttpClient } from '@angular/common/http';
import { EnvironmentProviders, makeEnvironmentProviders, Provider } from '@angular/core';
import { ActivityService } from './activity/activity.service';
import { ActivitySqlService } from './activity/activity-sql.service';
import { CourseService } from './course/course.service';
import { CourseApiService } from './course/course-api.service';
import { CourseSqlService } from './course/course-sql.service';
import { EquipmentService } from './equipment/equipment.service';
import { EquipmentSqlService } from './equipment/equipment-sql.service';
import { EquipmentMaintenanceService } from './equipment/equipment-maintenance.service';
import { EquipmentMaintenanceSqlService } from './equipment/equipment-maintenance-sql.service';
import { EquipmentUnitService } from './equipment/equipment-unit.service';
import { EquipmentUnitSqlService } from './equipment/equipment-unit-sql.service';
import { PaymentService } from './payment/payment.service';
import { PaymentApiService } from './payment/payment-api.service';
import { PaymentSqlService } from './payment/payment-sql.service';
import { SubscriptionService } from './subscription/subscription.service';
import { SubscriptionApiService } from './subscription/subscription-api.service';
import { SubscriptionSqlService } from './subscription/subscription-sql.service';
import { OnlineSubscriptionService } from './online-subscription/online-subscription.service';
import { OnlineSubscriptionSqlService } from './online-subscription/online-subscription-sql.service';
import { SessionService } from './session/session.service';
import { SessionSqlService } from './session/session-sql.service';
import { UserService } from './user/user.service';
import { UserApiService } from './user/user-api.service';
import { UserSqlService } from './user/user-sql.service';

export function provideSqlData(): Provider[] {
  return [
    { provide: UserService, useExisting: UserSqlService },
    { provide: SubscriptionService, useExisting: SubscriptionSqlService },
    { provide: CourseService, useExisting: CourseSqlService },
    { provide: PaymentService, useExisting: PaymentSqlService },
    { provide: SessionService, useExisting: SessionSqlService },
    { provide: EquipmentService, useExisting: EquipmentSqlService },
    { provide: EquipmentUnitService, useExisting: EquipmentUnitSqlService },
    { provide: EquipmentMaintenanceService, useExisting: EquipmentMaintenanceSqlService },
    { provide: ActivityService, useExisting: ActivitySqlService },
    { provide: OnlineSubscriptionService, useExisting: OnlineSubscriptionSqlService },
  ];
}

export function provideApiData(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(),
    { provide: UserService, useExisting: UserApiService },
    { provide: SubscriptionService, useExisting: SubscriptionApiService },
    { provide: CourseService, useExisting: CourseApiService },
    { provide: PaymentService, useExisting: PaymentApiService },
    // No activities endpoint yet: keep the browser database until ActivityApiService exists.
    { provide: ActivityService, useExisting: ActivitySqlService },
    // No equipment endpoints yet: keep the browser database until the API services exist.
    { provide: EquipmentService, useExisting: EquipmentSqlService },
    { provide: EquipmentUnitService, useExisting: EquipmentUnitSqlService },
    { provide: EquipmentMaintenanceService, useExisting: EquipmentMaintenanceSqlService },
    // No payment provider nor mail server yet: keep the simulation until the backend exists.
    { provide: OnlineSubscriptionService, useExisting: OnlineSubscriptionSqlService },
  ]);
}
