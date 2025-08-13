export class UserEntity {
    id = 0;
    user_id = "";
    nickname = "";
    avatar = "";
    desc = "";
    cookie = "";
    status: 'expired' | 'logined' = "logined";
    created_at = new Date();
    updated_at = new Date();
}

export const uKeys = ['user_id'];