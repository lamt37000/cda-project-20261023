export type UserListItem = {
  id: number;
  lastName: string;
  firstName: string;
  email: string;
  role: string | null;
  personActive: boolean;
  userActive: boolean | null;
};

/** Search criteria of the users list. `page` starts at 1. */
export type UserSearch = {
  /** Text looked for in the name and the email. */
  query?: string;
  /** Name of the role the user must have. */
  role?: string | null;
  page: number;
  pageSize: number;
};

export type AddressType = 'MAIN' | 'BILLING';

/** An address: the empty string means "not filled in". */
export type Address = {
  type: AddressType;
  line2: string;
  line3: string;
  line4: string;
  line5: string;
  postalCode: string;
  city: string;
  country: string;
};

export type UserTitle = { id: number; label: string };

/** A user with every field of the edit form. */
export type UserDetails = UserListItem & {
  titleId: number | null;
  birthDate: string | null;
  phone?: string | null;
  addresses: Address[];
};

/** Subscription of a person, as shown on the personal space. */
export type UserSubscription = {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
};

/** PERSON_SUBSCRIPTIONS.status of a subscription ended by the member. */
export const CANCELLED_STATUS = 'CANCELLED';

/** Error message thrown by `UserService.update` when another person has the e-mail. */
export const EMAIL_TAKEN = 'EMAIL_TAKEN';

export type UserInput = Omit<UserDetails, 'id'>;
