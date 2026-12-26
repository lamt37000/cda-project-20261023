import { Address } from '../../../models/user-list.models';

export type RegisterForm = {
  titleId: string;
  lastName: string;
  firstName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  address: Omit<Address, 'type'>;
  password: string;
  passwordConfirmation: string;
  gdprAccepted: boolean;
};

export const EMPTY_REGISTER_FORM: RegisterForm = {
  titleId: '',
  lastName: '',
  firstName: '',
  dateOfBirth: '',
  email: '',
  phone: '',
  address: {
    line2: '',
    line3: '',
    line4: '',
    line5: '',
    postalCode: '',
    city: '',
    country: 'France',
  },
  password: '',
  passwordConfirmation: '',
  gdprAccepted: false,
};
