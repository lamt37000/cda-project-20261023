import { Page } from '../../../models/page.models';
import { PaymentListItem, PaymentSearch } from '../../../models/payment.models';

/**
 * Payments (paiements) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class PaymentService {
  /** One page of the payments sorted by date (`criteria.order`), with the total count. */
  abstract search(criteria: PaymentSearch): Promise<Page<PaymentListItem>>;
}
