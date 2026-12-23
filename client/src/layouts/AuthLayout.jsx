import { Link, Outlet } from 'react-router-dom'
import BrandLogo from '../components/ui/BrandLogo'

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-rose-50 via-white to-purple-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex justify-center">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <Outlet />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          GramBlog • Powered by ASP.NET Core .NET 10
        </p>
      </div>
    </div>
  )
}
