import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-surface-50 bg-mesh">
      <Sidebar />
      <main className="ml-[264px] transition-all duration-300">
        <div className="p-8 max-w-[1440px] animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  )
}
