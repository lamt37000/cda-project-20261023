export type UserListItem = {
  id: number;
  lastName: string;
  firstName: string;
  email: string;
  role: string | null;
  personActive: boolean;
  userActive: boolean | null;
};
