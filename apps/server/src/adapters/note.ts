import { PostgresAdapter } from '@movenotes/db';
import { NoteEntity } from '@movenotes/db';

export const noteDB = new PostgresAdapter<NoteEntity>({
  tableName: 'notes'
});