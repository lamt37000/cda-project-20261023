import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  it('adds the toasts in order, each with its type', () => {
    service.success('Enregistré.');
    service.error('Échec.');
    service.info('Information.');

    expect(
      service.toasts().map(({ type, message, duration }) => ({ type, message, duration })),
    ).toEqual([
      { type: 'success', message: 'Enregistré.', duration: 5000 },
      { type: 'error', message: 'Échec.', duration: 8000 },
      { type: 'info', message: 'Information.', duration: 5000 },
    ]);
  });

  it('removes a toast when it is dismissed', () => {
    service.success('Premier.');
    service.success('Second.');

    service.dismiss(service.toasts()[0].id);

    expect(service.toasts().map((toast) => toast.message)).toEqual(['Second.']);
  });

  it('removes a success after 5 seconds and an error after 8 seconds', () => {
    service.success('Enregistré.');
    service.error('Échec.');

    vi.advanceTimersByTime(5000);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['Échec.']);

    vi.advanceTimersByTime(3000);
    expect(service.toasts()).toEqual([]);
  });
});
