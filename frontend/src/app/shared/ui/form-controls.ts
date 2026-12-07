import { CancelButton } from './button/cancel-button/cancel-button';
import { DangerButton } from './button/danger-button/danger-button';
import { SaveButton } from './button/save-button/save-button';
import { InputField } from './input-field/input-field';

export const FORM_CONTROLS = [InputField, SaveButton, CancelButton, DangerButton] as const;
