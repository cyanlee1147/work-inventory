import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/route'
import { getEntries, createEntry } from '../../lib/notion'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: '請先登入' }, { status: 401 })
  try {
    const entries = await getEntries(session.user.email)
    return NextResponse.json(entries)
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: '請先登入' }, { status: 401 })
  try {
    const body = await req.json()
    const { date, start, end, cat, desc, tasks } = body
    if (!date || !start || !desc)
      return NextResponse.json({ error: '請填寫日期、開始時間與工作內容' }, { status: 400 })
    const page = await createEntry({ date, start, end, cat, desc, tasks, email: session.user.email })
    return NextResponse.json({ id: page.id })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
