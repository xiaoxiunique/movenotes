export interface BaseRes<T = NoteList> {
    code: number;
    success: boolean;
    msg: string;
    data: T;
}

export interface NoteList {
    cursor: string;
    has_more: boolean;
    notes: Note[];
}

export interface Note {
    note_id: string;
    display_title: string;
    type: string;
    cover: Cover;
    user: User;
    interact_info: Interactinfo;
    xsec_token: string;
}

interface Interactinfo {
    liked: boolean;
    liked_count: string;
}

interface User {
    avatar: string;
    xsec_token: string;
    user_id: string;
    nickname: string;
}

interface Cover {
    height: number;
    width: number;
    info_list: Infolist[];
    url_pre: string;
    url_default: string;
}

interface Infolist {
    image_scene: string;
    url: string;
}