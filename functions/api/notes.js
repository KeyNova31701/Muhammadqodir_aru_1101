import { connect } from '@tidbcloud/serverless';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'projects';

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  };

  try {
    const dbUrl = env.DATABASE_URL ||
      'mysql://2G1ZrZY1KDDBQTs.root:dvEEmTDq07pW23UO@https://tidbcloud.com';
    const conn = connect({ url: dbUrl });

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS names_book (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(80) NOT NULL,
        note VARCHAR(140) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(100) NOT NULL,
        author VARCHAR(80) NOT NULL,
        category VARCHAR(40) DEFAULT 'Web',
        description VARCHAR(300) NOT NULL,
        likes INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    if (type === 'names') {
      if (request.method === 'GET') {
        const rows = await conn.execute('SELECT id, full_name, note, created_at FROM names_book ORDER BY id DESC LIMIT 100');
        return new Response(JSON.stringify(rows), { status: 200, headers });
      }
      if (request.method === 'POST') {
        const body = await request.json();
        const fullName = String(body.full_name || '').trim().slice(0, 80);
        const note = String(body.note || '').trim().slice(0, 140);
        if (!fullName) return new Response(JSON.stringify({ error: 'Ismingizni kiriting!' }), { status: 400, headers });

        await conn.execute('INSERT INTO names_book (full_name, note) VALUES (?, ?)', [fullName, note]);
        return new Response(JSON.stringify({ ok: true }), { status: 201, headers });
      }
      if (request.method === 'DELETE') {
        const id = Number(url.searchParams.get('id'));
        if (!id) return new Response(JSON.stringify({ error: 'ID topilmadi' }), { status: 400, headers });
        await conn.execute('DELETE FROM names_book WHERE id = ?', [id]);
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }
    }

    if (request.method === 'GET') {
      const rows = await conn.execute('SELECT id, title, author, category, description, likes, created_at FROM projects ORDER BY id DESC LIMIT 60');
      return new Response(JSON.stringify(rows), { status: 200, headers });
    }
    if (request.method === 'POST') {
      const body = await request.json();
      const title = String(body.title || '').trim().slice(0, 100);
      const author = String(body.author || '').trim().slice(0, 80);
      const category = String(body.category || 'Web').trim().slice(0, 40);
      const description = String(body.description || '').trim().slice(0, 300);
      if (!title || !author || !description) {
        return new Response(JSON.stringify({ error: "Barcha maydonlarni to'ldiring!" }), { status: 400, headers });
      }
      await conn.execute(
        'INSERT INTO projects (title, author, category, description) VALUES (?, ?, ?, ?)',
        [title, author, category, description]
      );
      return new Response(JSON.stringify({ ok: true }), { status: 201, headers });
    }
    if (request.method === 'PATCH') {
      const body = await request.json();
      const id = Number(body.id);
      if (!id) return new Response(JSON.stringify({ error: "ID noto'g'ri" }), { status: 400, headers });
      await conn.execute('UPDATE projects SET likes = likes + 1 WHERE id = ?', [id]);
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }
    if (request.method === 'DELETE') {
      const id = Number(url.searchParams.get('id'));
      if (!id) return new Response(JSON.stringify({ error: 'ID topilmadi' }), { status: 400, headers });
      await conn.execute('DELETE FROM projects WHERE id = ?', [id]);
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    return new Response(JSON.stringify({ error: 'Metod ruxsat etilmagan' }), { status: 405, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers });
  }
}
