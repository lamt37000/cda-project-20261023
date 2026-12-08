import { provideHttpClient } from '@angular/common/http';
import { EnvironmentProviders, makeEnvironmentProviders, Provider } from '@angular/core';
import { USER_SERVICE } from './user/user.service';
import { UserApiService } from './user/user-api.service';
import { UserSqlService } from './user/user-sql.service';

export function provideSqlData(): Provider[] {
  return [{ provide: USER_SERVICE, useExisting: UserSqlService }];
}

export function provideApiData(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(),
    { provide: USER_SERVICE, useExisting: UserApiService },
  ]);
}
