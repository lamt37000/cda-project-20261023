import { provideHttpClient } from '@angular/common/http';
import { EnvironmentProviders, makeEnvironmentProviders, Provider } from '@angular/core';
import { UserService } from './user/user.service';
import { UserApiService } from './user/user-api.service';
import { UserSqlService } from './user/user-sql.service';

export function provideSqlData(): Provider[] {
  return [{ provide: UserService, useExisting: UserSqlService }];
}

export function provideApiData(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(),
    { provide: UserService, useExisting: UserApiService },
  ]);
}
