import { Client } from '@notionhq/client'

const notion = new Client({ auth: process.env.NOTION_TOKEN })
const DB_ID  = process.env.NOTION_DATABASE_ID

export async function createEntry({ date, start, end, cat, desc, tasks, email }) {
  return notion.pages.create({
    parent: { database_id: DB_ID },
    properties: {
      '工作描述': { title: [{ text: { content: desc } }] },
      '日期':     { date:  { start: date } },
      '開始時間': { rich_text: [{ text: { content: start } }] },
      '結束時間': { rich_text: [{ text: { content: end || '' } }] },
      '工作類別': { select: cat ? { name: cat } : null },
      '任務標籤': {
        multi_select: tasks
          ? tasks.split(',').map(t => ({ name: t.trim() })).filter(t => t.name)
          : []
      },
      '使用者':   { email: email },
    },
  })
}

export async function getEntries(email) {
  const results = []
  let cursor

  do {
    const res = await notion.databases.query({
      database_id: DB_ID,
      filter: { property: '使用者', email: { equals: email } },
      sorts: [{ property: '日期', direction: 'descending' }],
      page_size: 100,
      start_cursor: cursor,
    })
    results.push(...res.results)
    cursor = res.has_more ? res.next_cursor : undefined
  } while (cursor)

  return results.map(page => ({
    id:    page.id,
    date:  page.properties['日期']?.date?.start ?? '',
    start: page.properties['開始時間']?.rich_text?.[0]?.plain_text ?? '',
    end:   page.properties['結束時間']?.rich_text?.[0]?.plain_text ?? '',
    cat:   page.properties['工作類別']?.select?.name ?? '',
    desc:  page.properties['工作描述']?.title?.[0]?.plain_text ?? '',
    tasks: page.properties['任務標籤']?.multi_select?.map(t => t.name).join(', ') ?? '',
  }))
}

export async function deleteEntry(id) {
  return notion.pages.update({ page_id: id, archived: true })
}
