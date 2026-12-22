import type { ReactNode } from 'react'
import logo from '../../assets/wellnest-logo.png'
import leaves from '../../assets/wellness-leaves.jpg'

export const AuthLayout = ({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}) => {
  return (
    <main className="page-container py-8 sm:py-14">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-card border border-soft-border bg-surface-white shadow-soft md:grid-cols-2">
        <aside className="hidden flex-col justify-between gap-8 bg-primary-green p-8 text-white md:flex">
          <span className="inline-flex w-fit rounded-xl bg-white px-2.5 py-1.5">
            <img src={logo} alt="WellNest" className="h-8 w-auto" width={640} height={322} />
          </span>
          <div>
            <p className="text-title font-bold text-white">A calmer way to care for yourself.</p>
            <p className="mt-2 text-body-sm text-white/85">
              Wellness information, personal tools and supportive guidance in one place.
            </p>
          </div>
          <img src={leaves} alt="" aria-hidden="true" className="w-full rounded-control opacity-30" loading="lazy" />
        </aside>

        <div className="p-6 sm:p-8">
          <h1 className="section-title mb-1">{title}</h1>
          <p className="body-text mb-6">{subtitle}</p>
          {children}
          {footer && <div className="mt-5 text-body-sm text-secondary-text">{footer}</div>}
        </div>
      </div>
    </main>
  )
}
