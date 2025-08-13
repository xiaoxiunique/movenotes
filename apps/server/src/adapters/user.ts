import { PostgresAdapter } from '@movenotes/db';
import { UserEntity } from '@movenotes/db';

export const userDB = new PostgresAdapter<UserEntity>({
  tableName: 'users'
});