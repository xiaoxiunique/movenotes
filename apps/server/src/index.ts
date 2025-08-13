import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { XhsPoster, fetchXhsNoteData } from '@movenotes/sdk'
import { validCookie, backupLiked, backupCollected, createTask } from './libs.js'

const app = new Hono()

// 静态网页 - 用于ICP备案
app.get('/', (c) => {
  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>小红书数据服务 - XHS Data Service</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 40px 20px;
            background: rgba(255, 255, 255, 0.95);
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            backdrop-filter: blur(10px);
        }

        .header {
            text-align: center;
            margin-bottom: 40px;
        }

        .logo {
            width: 80px;
            height: 80px;
            background: linear-gradient(45deg, #ff6b6b, #ee5a24);
            border-radius: 20px;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36px;
            color: white;
            font-weight: bold;
        }

        h1 {
            color: #2c3e50;
            margin-bottom: 10px;
            font-size: 2.5em;
            font-weight: 700;
        }

        .subtitle {
            color: #7f8c8d;
            font-size: 1.2em;
            margin-bottom: 30px;
        }

        .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin: 40px 0;
        }

        .feature {
            padding: 25px;
            background: white;
            border-radius: 15px;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.08);
            text-align: center;
            transition: transform 0.3s ease;
        }

        .feature:hover {
            transform: translateY(-5px);
        }

        .feature-icon {
            font-size: 2.5em;
            margin-bottom: 15px;
        }

        .feature h3 {
            color: #2c3e50;
            margin-bottom: 10px;
            font-size: 1.3em;
        }

        .feature p {
            color: #7f8c8d;
            line-height: 1.5;
        }

        .api-section {
            background: #f8f9fa;
            padding: 30px;
            border-radius: 15px;
            margin: 30px 0;
        }

        .api-title {
            color: #2c3e50;
            font-size: 1.5em;
            margin-bottom: 20px;
            text-align: center;
        }

        .endpoint {
            background: white;
            padding: 20px;
            border-radius: 10px;
            margin: 15px 0;
            border-left: 4px solid #3498db;
        }

        .method {
            display: inline-block;
            background: #3498db;
            color: white;
            padding: 4px 12px;
            border-radius: 6px;
            font-size: 0.9em;
            font-weight: bold;
            margin-right: 10px;
        }

        .method.post {
            background: #e74c3c;
        }

        .url {
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            color: #2c3e50;
            font-weight: bold;
        }

        .description {
            color: #7f8c8d;
            margin-top: 8px;
            font-size: 0.95em;
        }

        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 30px;
            border-top: 1px solid #ecf0f1;
            color: #95a5a6;
        }

        .status-badge {
            display: inline-block;
            background: #27ae60;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 0.9em;
            font-weight: bold;
            margin-left: 10px;
        }

        @media (max-width: 768px) {
            .container {
                margin: 20px;
                padding: 30px 20px;
            }

            h1 {
                font-size: 2em;
            }

            .features {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">📱</div>
            <h1>小红书数据服务</h1>
            <p class="subtitle">XHS Data Service API<span class="status-badge">运行中</span></p>
        </div>

        <div class="features">
            <div class="feature">
                <div class="feature-icon">🚀</div>
                <h3>高性能</h3>
                <p>基于 Node.js 和 Hono 框架，高效稳定的数据处理</p>
            </div>
            <div class="feature">
                <div class="feature-icon">🔒</div>
                <h3>功能完整</h3>
                <p>支持用户认证、笔记获取、点赞收藏等完整功能</p>
            </div>
            <div class="feature">
                <div class="feature-icon">📊</div>
                <h3>数据完整</h3>
                <p>支持图片和视频笔记，自动优化图片格式</p>
            </div>
        </div>

        <div class="api-section">
            <h2 class="api-title">🔌 主要 API 接口</h2>

            <div class="endpoint">
                <span class="method post">POST</span>
                <span class="url">/valid-cookie</span>
                <div class="description">验证用户 Cookie 有效性</div>
            </div>

            <div class="endpoint">
                <span class="method post">POST</span>
                <span class="url">/like-note</span>
                <div class="description">点赞指定笔记</div>
            </div>

            <div class="endpoint">
                <span class="method post">POST</span>
                <span class="url">/collect-note</span>
                <div class="description">收藏指定笔记</div>
            </div>
        </div>

        <div class="footer">
            <p>© 2024 XHS Data Service. 本服务仅供学习和研究使用。</p>
            <p style="margin-top: 10px; font-size: 0.9em;">
                服务状态: <span style="color: #27ae60;">正常运行</span> |
                最后更新: ${new Date().toLocaleString('zh-CN')}
            </p>
        </div>
    </div>
</body>
</html>
  `

  return c.html(html)
})

// 验证cookie
app.post('/valid-cookie', async (c) => {
  try {
    const { cookie } = await c.req.json()
    if (!cookie) {
      return c.json({ message: 'Missing cookie parameter' }, 400)
    }

    const userId = await validCookie(cookie)
    if (userId) {
      return c.json({ success: true, data: { user_id: userId } })
    } else {
      return c.json({ success: false, message: 'Invalid or expired cookie' }, 401)
    }
  } catch (error) {
    return c.json({ message: 'Failed to validate cookie', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 备份点赞的笔记
app.post('/backup-liked', async (c) => {
  try {
    const { user_id } = await c.req.json()
    if (!user_id) {
      return c.json({ message: 'Missing user_id parameter' }, 400)
    }

    const result = await backupLiked(user_id)
    if (result) {
      return c.json({ success: true, message: 'Liked notes backed up successfully' })
    } else {
      return c.json({ success: false, message: 'Failed to backup liked notes (token may be expired)' }, 401)
    }
  } catch (error) {
    return c.json({ message: 'Failed to backup liked notes', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 备份收藏的笔记
app.post('/backup-collected', async (c) => {
  try {
    const { user_id } = await c.req.json()
    if (!user_id) {
      return c.json({ message: 'Missing user_id parameter' }, 400)
    }

    const result = await backupCollected(user_id)
    if (result) {
      return c.json({ success: true, message: 'Collected notes backed up successfully' })
    } else {
      return c.json({ success: false, message: 'Failed to backup collected notes (token may be expired)' }, 401)
    }
  } catch (error) {
    return c.json({ message: 'Failed to backup collected notes', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 创建任务
app.post('/create-task', async (c) => {
  try {
    const { user_id } = await c.req.json()
    if (!user_id) {
      return c.json({ message: 'Missing user_id parameter' }, 400)
    }

    const task = await createTask(user_id)
    if (task) {
      return c.json({ success: true, data: task })
    } else {
      return c.json({ success: false, message: 'Failed to create task (no pending notes or token expired)' }, 400)
    }
  } catch (error) {
    return c.json({ message: 'Failed to create task', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 获取用户信息
app.post('/my-info', async (c) => {
  try {
    const { cookie } = await c.req.json()
    if (!cookie) {
      return c.json({ message: 'Missing cookie parameter' }, 400)
    }

    const poster = new XhsPoster(cookie)
    const info = await poster.myInfo()
    return c.json({ success: true, data: info.data })
  } catch (error) {
    return c.json({ message: 'Failed to get user info', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 点赞笔记
app.post('/like-note', async (c) => {
  try {
    const { cookie, note_oid } = await c.req.json()
    if (!cookie || !note_oid) {
      return c.json({ message: 'Missing required parameters: cookie, note_oid' }, 400)
    }

    const poster = new XhsPoster(cookie)
    const result = await poster.like(note_oid)
    return c.json({ success: true, data: result })
  } catch (error) {
    return c.json({ message: 'Failed to like note', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 收藏笔记
app.post('/collect-note', async (c) => {
  try {
    const { cookie, note_oid } = await c.req.json()
    if (!cookie || !note_oid) {
      return c.json({ message: 'Missing required parameters: cookie, note_oid' }, 400)
    }

    const poster = new XhsPoster(cookie)
    const result = await poster.collect(note_oid)
    return c.json({ success: true, data: result })
  } catch (error) {
    return c.json({ message: 'Failed to collect note', error: error instanceof Error ? error.message : String(error) }, 500)
  }
})

// 通过短链接获取小红书笔记数据
app.post('/fetch-note', async (c) => {
  try {
    const { shortUrl } = await c.req.json()
    if (!shortUrl) {
      return c.json({ message: 'Missing required parameter: shortUrl' }, 400)
    }

    // 验证URL格式
    if (!shortUrl.includes('xhslink.com')) {
      return c.json({ message: 'Invalid URL format. Please provide a valid xiaohongshu short link (xhslink.com)' }, 400)
    }

    const noteData = await fetchXhsNoteData(shortUrl)
    return c.json({ success: true, data: noteData })
  } catch (error) {
    return c.json({
      success: false,
      message: 'Failed to fetch note data',
      error: error instanceof Error ? error.message : String(error)
    }, 500)
  }
})

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})