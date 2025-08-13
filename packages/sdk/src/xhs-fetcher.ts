import got from 'got';

// 解析Cookie的辅助函数
function parseCookies(setCookieHeaders: string[] | undefined): string {
    if (!setCookieHeaders) return '';

    return setCookieHeaders.map(cookie => {
        const match = cookie.match(/^([^=]+)=([^;]+)/);
        return match ? `${match[1]}=${match[2]}` : '';
    }).filter(Boolean).join('; ');
}

// 转换图片URL为JPG格式的辅助函数
function convertToJpgUrl(baseUrl: string): string {
    if (!baseUrl) return '';

    // 添加JPG格式转换参数
    const jpgParam = 'imageView2/2/w/0/format/jpg/v3';

    return baseUrl.includes('?')
        ? `${baseUrl}&${jpgParam}`
        : `${baseUrl}?${jpgParam}`;
}

// 解析页面中的 window.__INITIAL_STATE__ 数据
function parseInitialState(html: string): any {
    const initialStateIndex = html.indexOf('window.__INITIAL_STATE__');
    if (initialStateIndex === -1) return null;
    
    const startIndex = html.indexOf('=', initialStateIndex) + 1;
    let braceCount = 0;
    let inString = false;
    let escapeNext = false;
    let endIndex = startIndex;
    
    for (let i = startIndex; i < html.length; i++) {
        const char = html[i];
        
        if (escapeNext) {
            escapeNext = false;
            continue;
        }
        
        if (char === '\\') {
            escapeNext = true;
            continue;
        }
        
        if (char === '"' && !escapeNext) {
            inString = !inString;
            continue;
        }
        
        if (!inString) {
            if (char === '{') {
                braceCount++;
            } else if (char === '}') {
                braceCount--;
                if (braceCount === 0) {
                    endIndex = i + 1;
                    break;
                }
            }
        }
    }
    
    let jsonStr = html.substring(startIndex, endIndex).trim();
    jsonStr = jsonStr.replace(/:\s*undefined/g, ': null');
    
    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        return null;
    }
}

// 笔记数据类型定义
export interface XhsNoteData {
    noteId: string;
    title: string;
    desc: string;
    type: 'normal' | 'video';
    user: {
        userId: string;
        nickname: string;
        avatar: string;
    };
    tags: Array<{
        id: string;
        name: string;
        type: string;
    }>;
    images: Array<{
        url: string;
        width: number;
        height: number;
    }>;
    video?: {
        url: string;
        duration: number;
        width: number;
        height: number;
        cover: string;
    };
    stats: {
        likedCount: string;
        collectedCount: string;
        commentCount: string;
        shareCount: string;
    };
    time: number;
    ipLocation: string;
}

/**
 * 获取小红书笔记数据
 * @param shortUrl 小红书短链接 (如: http://xhslink.com/m/8x5NdTcsbct)
 * @returns 格式化后的笔记数据对象，如果失败则抛出错误
 */
export async function fetchXhsNoteData(shortUrl: string): Promise<XhsNoteData> {
    try {
        // 第一步：请求短链接获取重定向和Cookie
        const redirectRes = await got(shortUrl, {
            followRedirect: false,
            throwHttpErrors: false,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                'Accept-Encoding': 'gzip, deflate, br',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'none',
                'Sec-Fetch-User': '?1',
                'Upgrade-Insecure-Requests': '1'
            }
        });

        if (redirectRes.statusCode !== 302 || !redirectRes.headers.location) {
            throw new Error('短链接重定向失败');
        }

        // 解析获取到的Cookie
        const cookies = parseCookies(redirectRes.headers['set-cookie']);

        // 第二步：使用Cookie请求最终URL
        const finalRes = await got(redirectRes.headers.location, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                'Accept-Encoding': 'gzip, deflate, br',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'cross-site',
                'Sec-Fetch-User': '?1',
                'Referer': shortUrl,
                'Upgrade-Insecure-Requests': '1',
                'Cookie': cookies
            }
        });

        if (finalRes.statusCode !== 200) {
            throw new Error(`请求最终页面失败: ${finalRes.statusCode}`);
        }

        // 解析页面数据
        const initialState = parseInitialState(finalRes.body);
        if (!initialState) {
            throw new Error('无法解析页面数据');
        }

        // 提取笔记数据
        const noteState = initialState.note;
        if (!noteState) {
            throw new Error('未找到笔记数据');
        }

        let note = null;
        let noteId = null;

        // 尝试多种方式获取笔记数据
        if (noteState.currentNoteId && noteState.noteDetailMap) {
            // 方式1: 通过 currentNoteId 获取
            noteId = noteState.currentNoteId;
            const noteDetail = noteState.noteDetailMap[noteId];
            if (noteDetail && noteDetail.note) {
                note = noteDetail.note;
            }
        }

        if (!note && noteState.firstNoteId && noteState.noteDetailMap) {
            // 方式2: 通过 firstNoteId 获取
            noteId = noteState.firstNoteId;
            const noteDetail = noteState.noteDetailMap[noteId];
            if (noteDetail && noteDetail.note) {
                note = noteDetail.note;
            }
        }

        if (!note && noteState.noteDetailMap) {
            // 方式3: 获取第一个可用的笔记
            const noteIds = Object.keys(noteState.noteDetailMap);
            for (const id of noteIds) {
                if (id !== 'undefined') {
                    const noteDetail = noteState.noteDetailMap[id];
                    if (noteDetail && noteDetail.note && Object.keys(noteDetail.note).length > 0) {
                        note = noteDetail.note;
                        noteId = id;
                        break;
                    }
                }
            }
        }

        if (!note || !noteId) {
            throw new Error('未找到笔记详情');
        }

        // 格式化返回数据
        const result: XhsNoteData = {
            noteId: note.noteId,
            title: note.title || '',
            desc: note.desc || '',
            type: note.type === 'video' ? 'video' : 'normal',
            user: {
                userId: note.user.userId,
                nickname: note.user.nickname,
                avatar: note.user.avatar
            },
            tags: (note.tagList || []).map((tag: any) => ({
                id: tag.id,
                name: tag.name,
                type: tag.type
            })),
            images: (note.imageList || []).map((img: any) => ({
                url: convertToJpgUrl(img.urlDefault || img.urlPre || img.url),
                width: img.width,
                height: img.height
            })),
            stats: {
                likedCount: note.interactInfo?.likedCount || '0',
                collectedCount: note.interactInfo?.collectedCount || '0',
                commentCount: note.interactInfo?.commentCount || '0',
                shareCount: note.interactInfo?.shareCount || '0'
            },
            time: note.time,
            ipLocation: note.ipLocation || ''
        };

        // 如果是视频类型，添加视频信息
        if (note.type === 'video' && note.video) {
            const videoStream = note.video.media?.stream?.h264?.[0];
            if (videoStream) {
                const baseCoverUrl = note.imageList?.[0]?.urlDefault || note.imageList?.[0]?.urlPre || '';

                result.video = {
                    url: videoStream.masterUrl,
                    duration: Math.round(videoStream.duration / 1000), // 转换为秒
                    width: videoStream.width,
                    height: videoStream.height,
                    cover: convertToJpgUrl(baseCoverUrl)
                };
            }
        }

        return result;

    } catch (error) {
        throw new Error(`获取笔记数据失败: ${error instanceof Error ? error.message : String(error)}`);
    }
}