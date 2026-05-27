import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { deleteEntry } from '../../../lib/notion'

export async function DELETE(req, { params }) {
  const session = await getServerSession()
  if (!session) return NextResponse.json({ error: '請先登入' }, { status: 401 })
  try {
    await deleteEntry(params.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
