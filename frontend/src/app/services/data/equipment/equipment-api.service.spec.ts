import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EquipmentInput } from '../../../models/equipment.models';
import { EquipmentApiService } from './equipment-api.service';
import { DuplicateEquipmentCodeError, EquipmentInUseError } from './equipment.service';

const INPUT: EquipmentInput = {
  code: 'MAT-01',
  name: 'Tapis de course',
  description: '',
  reference: 'TC-2000',
  type: 'CARDIO',
};
const CONFLICT = { status: 409, statusText: 'Conflict' };

describe('EquipmentApiService', () => {
  let service: EquipmentApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EquipmentApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('searches with the text and the page in the query string', async () => {
    const result = service.search({ query: 'tapis', page: 2, pageSize: 10 });

    http
      .expectOne({ method: 'GET', url: '/api/equipment?page=2&pageSize=10&query=tapis' })
      .flush({ items: [], total: 0 });

    expect(await result).toEqual({ items: [], total: 0 });
  });

  it('resolves undefined on a 404', async () => {
    const result = service.getById(99);

    http.expectOne('/api/equipment/99').flush(null, { status: 404, statusText: 'Not Found' });

    expect(await result).toBeUndefined();
  });

  it('creates with POST', async () => {
    const result = service.create(INPUT);

    const request = http.expectOne({ method: 'POST', url: '/api/equipment' });
    expect(request.request.body).toEqual(INPUT);
    request.flush({ id: 1, ...INPUT });

    expect(await result).toEqual({ id: 1, ...INPUT });
  });

  it('rejects with DuplicateEquipmentCodeError when the code is used', async () => {
    const result = service.update(1, INPUT);

    http.expectOne({ method: 'PATCH', url: '/api/equipment/1' }).flush(null, CONFLICT);

    await expect(result).rejects.toBeInstanceOf(DuplicateEquipmentCodeError);
  });

  it('rejects with EquipmentInUseError when the equipment is used', async () => {
    const result = service.delete(1);

    http.expectOne({ method: 'DELETE', url: '/api/equipment/1' }).flush(null, CONFLICT);

    await expect(result).rejects.toBeInstanceOf(EquipmentInUseError);
  });
});
