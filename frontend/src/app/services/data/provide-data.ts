import { provideHttpClient } from '@angular/common/http';
import { EnvironmentProviders, makeEnvironmentProviders, Provider } from '@angular/core';
import { CourseService } from './course/course.service';
import { CourseApiService } from './course/course-api.service';
import { CourseSqlService } from './course/course-sql.service';
import { SubscriptionService } from './subscription/subscription.service';
import { SubscriptionApiService } from './subscription/subscription-api.service';
import { SubscriptionSqlService } from './subscription/subscription-sql.service';
import { UserService } from './user/user.service';
import { UserApiService } from './user/user-api.service';
import { UserSqlService } from './user/user-sql.service';

export function provideSqlData(): Provider[] {
  return [
    { provide: UserService, useExisting: UserSqlService },
    { provide: SubscriptionService, useExisting: SubscriptionSqlService },
    { provide: CourseService, useExisting: CourseSqlService },
  ];
}

export function provideApiData(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(),
    { provide: UserService, useExisting: UserApiService },
    { provide: SubscriptionService, useExisting: SubscriptionApiService },
    { provide: CourseService, useExisting: CourseApiService },
  ]);
}
