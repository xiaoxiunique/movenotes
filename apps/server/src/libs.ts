import { XhsPoster } from '@movenotes/sdk';
import { uKeys } from '@movenotes/db';
import { noteDB } from './adapters/note.js';
import { taskDB } from './adapters/task.js';
import { userDB } from './adapters/user.js';

export function linkToParams(link: string) {
    const user_id = link.split('/').pop()?.split('?')[0];
    const xsec_token = link.split('xsec_token=')[1].split('&')[0];
    const xsec_source = link.split('xsec_source=')[1].split('&')[0];

    return {
        user_id: user_id || '',
        xsec_token: xsec_token || '',
        xsec_source: xsec_source || '',
    };
}

export async function validCookie(cookie: string) {
    const poster = new XhsPoster(cookie);
    try {
        const res = await poster.myInfo();
        if (!res.data?.guest) {
            await userDB.batchIns([{
                user_id: res.data.user_id,
                nickname: res.data.nickname,
                avatar: res.data.images,
                desc: res.data.desc,
                cookie,
                status: 'logined',
                created_at: new Date(),
                updated_at: new Date(),
            }], ['user_id']);

            return res.data.user_id;
        }
    } catch (error) {
        console.log('token is expired');
        return '';
    }
}

export async function backupLiked(user_id: string) {
    const user = await userDB.findOne({
        where: {
            user_id
        }
    });

    const poster = new XhsPoster(user!.cookie);
    const isExpired = await poster.isExpired();
    if (isExpired) {
        console.log('token is expired');
        return false;
    }

    const res = await poster.getAllLikes();
    const rows = res.data.notes.map((item) => ({
        action: 'liked',
        note_type: item.type || '',
        note_id: item.note_id,
        display_title: item.display_title || '',
        desc: '',
        cover: item.cover?.url_default || '',
        tag_list: [],
        user_id: item.user.user_id || '',
        status: 'pending' as const,
        created_at: new Date(),
        updated_at: new Date(),
    })).filter(Boolean);

    await noteDB.batchIns(rows, uKeys);
    return true;
}

export async function backupCollected(user_id: string) {
    const user = await userDB.findOne({
        where: {
            user_id
        }
    });

    const poster = new XhsPoster(user!.cookie);
    const isExpired = await poster.isExpired();
    if (isExpired) {
        console.log('token is expired');
        return false;
    }

    const info = await poster.myInfo();
    const res = await poster.getAllCollections(info.data.user_id, '', 'app_share');
    const rows = res.data.notes.map((item) => ({
        action: 'collected',
        note_type: item.type || '',
        note_id: item.note_id,
        display_title: item.display_title || '',
        desc: '',
        cover: item.cover?.url_default || '',
        tag_list: [],
        user_id: item.user.user_id || '',
        status: 'pending' as const,
        created_at: new Date(),
        updated_at: new Date(),
    })).filter(Boolean);

    await noteDB.batchIns(rows, uKeys);
    return true;
}

export async function createTask(user_id: string) {
    const user = await userDB.findOne({
        where: {
            user_id
        }
    });

    const poster = new XhsPoster(user!.cookie);
    const isExpired = await poster.isExpired();
    if (isExpired) {
        console.log('token is expired');
        return false;
    }

    const pendingNotes = await noteDB.findMany({
        where: {
            user_id,
            status: 'pending'
        }
    });

    if (pendingNotes.length === 0) {
        return null;
    }

    const task = await taskDB.create({
        data: {
            user_id,
            action: ['liked', 'collected'],
            total: pendingNotes.length,
            now: 0,
            status: 'pending',
            created_at: new Date(),
            updated_at: new Date(),
        }
    });

    return task;
}