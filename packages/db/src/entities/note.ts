export class NoteEntity {
    id = 0;
    action = 'liked';
    note_type = "";
    note_id = "";
    cover = "";
    display_title = "";
    desc = "";
    image_list: string[] = [];
    tag_list: string[] = [];
    user_id = "";
    status: 'pending' | 'done' = "pending";
    created_at = new Date();
    updated_at = new Date();
}

export const uKeys: (keyof NoteEntity)[] = ['note_id', 'user_id'];