import './globals.css'
import SessionProvider from './components/SessionProvider'

export const metadata = {
  title: '員工工作盤點',
  description: '記錄與分析每日工作時間',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  )
}
