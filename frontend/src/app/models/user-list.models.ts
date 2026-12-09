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
