/**
 * Auth configuration – adjust table and column names to match your SQL Server schema.
 * DO NOT commit real credentials; keep .env.local out of version control.
 */

export const authConfig = {
  /** Table that stores users (e.g. Users, UsersTable, PE_Users). */
  tableName: "UsersTable",

  /** Column for region/user identifier (e.g. RegionID, UserName). */
  regionIdColumn: "RegionID",

  /**
   * Column that stores the password.
   * - If useHashedPassword is true: column should store SHA2_256 hash (e.g. from HASHBYTES('SHA2_256', @password)).
   * - If false: column stores plain text (not recommended for production).
   */
  passwordColumn: "PasswordHash",

  /** Set to true if password column stores SHA2_256 hash; false for plain-text comparison. */
  useHashedPassword: true,

  /** Column for display name (e.g. FullName, Name). */
  fullNameColumn: "FullName",

  /** Optional column for role/type (e.g. UserType, Role). */
  userTypeColumn: "UserType",
} as const;

export type AuthConfig = typeof authConfig;
