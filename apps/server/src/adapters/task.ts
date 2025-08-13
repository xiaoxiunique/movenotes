import { PostgresAdapter } from '@movenotes/db';
import { TaskEntity } from '@movenotes/db';

export const taskDB = new PostgresAdapter<TaskEntity>({
  tableName: 'tasks'
});