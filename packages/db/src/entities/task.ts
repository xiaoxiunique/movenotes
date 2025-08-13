export class TaskEntity {
    id = 0;
    user_id = "";
    action = ['liked', 'collected'];
    total = 0;
    now = 0;
    status: 'pending' | 'done' = "pending";
    created_at = new Date();
    updated_at = new Date();
}